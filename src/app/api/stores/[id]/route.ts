import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isCloudinaryUrl } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { storeSchema } from "@/lib/validations";

type StoreRouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: Request,
  { params }: StoreRouteContext,
) {
  const { id } = await params;
  const store = await prisma.store.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      logoUrl: true,
      _count: {
        select: {
          products: { where: { active: true } },
          followers: true,
        },
      },
      products: {
        where: { active: true },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          stock: true,
          ratingAvg: true,
          ratingCount: true,
          images: {
            orderBy: { position: "asc" },
            take: 1,
            select: { url: true },
          },
        },
      },
    },
  });

  if (!store) {
    return NextResponse.json({ message: "Store not found" }, { status: 404 });
  }

  return NextResponse.json({
    store: {
      ...store,
      products: store.products.map((product) => ({
        ...product,
        price: product.price.toNumber(),
        ratingAvg: product.ratingAvg.toNumber(),
      })),
    },
  });
}

export async function PUT(
  request: Request,
  { params }: StoreRouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { message: "Debes iniciar sesión para editar una tienda." },
      { status: 401 },
    );
  }

  const { id } = await params;
  const store = await prisma.store.findUnique({
    where: { id },
    select: { id: true, ownerId: true },
  });

  if (!store) {
    return NextResponse.json({ message: "La tienda no existe." }, { status: 404 });
  }

  if (store.ownerId !== user.id) {
    return NextResponse.json(
      { message: "No tienes permiso para editar esta tienda." },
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

  const updateSchema = storeSchema
    .omit({ logoPublicId: true })
    .partial()
    .refine(
      (data) =>
        data.name !== undefined ||
        data.description !== undefined ||
        data.logoUrl !== undefined,
      { message: "Debes enviar al menos un campo para actualizar." },
    );
  const validation = updateSchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
      {
        message: "Revisa los datos de la tienda.",
        errors: validation.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { name, description, logoUrl } = validation.data;

  if (typeof logoUrl === "string") {
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return NextResponse.json(
        { message: "El servicio de imágenes no está configurado." },
        { status: 500 },
      );
    }

    if (!isCloudinaryUrl(logoUrl)) {
      return NextResponse.json(
        { message: "El logo debe ser una imagen de Cloudinary de esta tienda." },
        { status: 400 },
      );
    }
  }

  const updatedStore = await prisma.store.update({
    where: { id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description: description || null } : {}),
      ...(logoUrl !== undefined ? { logoUrl } : {}),
    },
  });

  return NextResponse.json({ store: updatedStore });
}
