import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { deleteImage } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validations";

type ProductRouteContext = {
  params: Promise<{ id: string }>;
};

function isUniqueOrForeignKeyError(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === "P2003" || error.code === "P2034")
  );
}

async function validateCategory(categoryId: string): Promise<boolean> {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });
  return category !== null;
}

async function deleteCloudinaryImages(
  images: Array<{ publicId: string }>,
): Promise<boolean> {
  const results = await Promise.allSettled(
    images.map((image) => deleteImage(image.publicId)),
  );
  return results.every((result) => result.status === "fulfilled");
}

export async function GET(
  _request: Request,
  { params }: ProductRouteContext,
) {
  const { id } = await params;
  const product = await prisma.product.findFirst({
    where: { id, active: true },
    include: {
      images: { orderBy: { position: "asc" } },
      category: { select: { id: true, name: true, slug: true } },
      store: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!product) {
    return NextResponse.json(
      { message: "El producto no existe o no está disponible." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    product: {
      ...product,
      price: product.price.toNumber(),
      ratingAvg: product.ratingAvg.toNumber(),
    },
  });
}

export async function PUT(
  request: Request,
  { params }: ProductRouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { message: "Debes iniciar sesión para editar un producto." },
      { status: 401 },
    );
  }

  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      active: true,
      store: { select: { ownerId: true } },
    },
  });

  if (!product) {
    return NextResponse.json(
      { message: "El producto no existe." },
      { status: 404 },
    );
  }

  if (product.store.ownerId !== user.id) {
    return NextResponse.json(
      { message: "No tienes permiso para editar este producto." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "El cuerpo de la solicitud no es un JSON válido." },
      { status: 400 },
    );
  }

  const validation = productSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      {
        message: "Revisa los datos del producto y sus imágenes.",
        errors: validation.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const data = validation.data;
  if (!(await validateCategory(data.categoryId))) {
    return NextResponse.json(
      { message: "La categoría seleccionada no existe." },
      { status: 400 },
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const currentProduct = await tx.product.findUnique({
      where: { id },
      include: { images: { select: { publicId: true } } },
    });

    if (!currentProduct) {
      return null;
    }

    const incomingPublicIds = new Set(
      data.images.map((image) => image.publicId),
    );
    const removedImages = currentProduct.images.filter(
      (image) => !incomingPublicIds.has(image.publicId),
    );

    const updatedProduct = await tx.product.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        price: new Prisma.Decimal(data.price),
        stock: data.stock,
        active: data.active ?? currentProduct.active,
        categoryId: data.categoryId,
      },
    });

    await tx.productImage.deleteMany({ where: { productId: id } });
    await tx.productImage.createMany({
      data: data.images.map((image, position) => ({
        ...image,
        position,
        productId: id,
      })),
    });

    return { product: updatedProduct, removedImages };
  });

  if (!result) {
    return NextResponse.json(
      { message: "El producto ya no existe." },
      { status: 404 },
    );
  }

  const imagesDeleted = await deleteCloudinaryImages(result.removedImages);

  return NextResponse.json({
    product: {
      ...result.product,
      price: result.product.price.toNumber(),
      ratingAvg: result.product.ratingAvg.toNumber(),
    },
    ...(imagesDeleted
      ? {}
      : {
          message:
            "El producto se actualizó, pero no se pudieron eliminar todas las imágenes anteriores de Cloudinary.",
        }),
  });
}

export async function DELETE(
  _request: Request,
  { params }: ProductRouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { message: "Debes iniciar sesión para eliminar un producto." },
      { status: 401 },
    );
  }

  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      store: { select: { ownerId: true } },
    },
  });

  if (!product) {
    return NextResponse.json(
      { message: "El producto no existe." },
      { status: 404 },
    );
  }

  if (product.store.ownerId !== user.id) {
    return NextResponse.json(
      { message: "No tienes permiso para eliminar este producto." },
      { status: 403 },
    );
  }

  let outcome:
    | { kind: "missing" }
    | { kind: "deactivated" }
    | { kind: "deleted"; images: Array<{ publicId: string }> };

  try {
    outcome = await prisma.$transaction(
      async (tx) => {
        const currentProduct = await tx.product.findUnique({
          where: { id },
          include: {
            images: { select: { publicId: true } },
            _count: { select: { orderItems: true } },
          },
        });

        if (!currentProduct) {
          return { kind: "missing" as const };
        }

        if (currentProduct._count.orderItems > 0) {
          await tx.product.update({
            where: { id },
            data: { active: false },
          });
          return { kind: "deactivated" as const };
        }

        await tx.conversation.updateMany({
          where: { productId: id },
          data: { productId: null },
        });
        await tx.product.delete({ where: { id } });

        return {
          kind: "deleted" as const,
          images: currentProduct.images,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (
      isUniqueOrForeignKeyError(error) &&
      error.code === "P2003"
    ) {
      const currentProduct = await prisma.product.findUnique({
        where: { id },
        select: {
          _count: { select: { orderItems: true } },
        },
      });

      if (currentProduct && currentProduct._count.orderItems > 0) {
        await prisma.product.update({
          where: { id },
          data: { active: false },
        });
        return NextResponse.json({
          deleted: false,
          message:
            "El producto tiene pedidos asociados y se desactivó en lugar de eliminarse.",
        });
      }

      throw error;
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return NextResponse.json(
        {
          message:
            "El producto cambió mientras se intentaba eliminar. Inténtalo nuevamente.",
        },
        { status: 409 },
      );
    }

    throw error;
  }

  if (outcome.kind === "missing") {
    return NextResponse.json(
      { message: "El producto ya no existe." },
      { status: 404 },
    );
  }

  if (outcome.kind === "deactivated") {
    return NextResponse.json({
      deleted: false,
      message:
        "El producto tiene pedidos asociados y se desactivó en lugar de eliminarse.",
    });
  }

  const imagesDeleted = await deleteCloudinaryImages(outcome.images);
  return NextResponse.json({
    deleted: true,
    ...(imagesDeleted
      ? {}
      : {
          message:
            "El producto se eliminó, pero no se pudieron borrar todas sus imágenes de Cloudinary.",
        }),
  });
}
