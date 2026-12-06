import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { isCloudinaryUrl } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { storeSchema } from "@/lib/validations";

export async function GET() {
  const stores = await prisma.store.findMany({
    orderBy: { createdAt: "desc" },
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
    },
  });

  return NextResponse.json({ stores });
}

async function findAvailableSlug(name: string): Promise<string> {
  const baseSlug = slugify(name);
  let suffix = 1;

  while (true) {
    const slug = suffix === 1 ? baseSlug : `${baseSlug}-${suffix}`;
    const existingStore = await prisma.store.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!existingStore) {
      return slug;
    }

    suffix += 1;
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { message: "Debes iniciar sesión para crear una tienda." },
      { status: 401 },
    );
  }

  const existingStore = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true },
  });

  if (existingStore) {
    return NextResponse.json(
      { message: "Ya tienes una tienda creada." },
      { status: 409 },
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

  const validation = storeSchema.safeParse(body);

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

  if (logoUrl) {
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

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const slug = await findAvailableSlug(name);

    try {
      const store = await prisma.$transaction(async (tx) => {
        const createdStore = await tx.store.create({
          data: {
            name,
            slug,
            description: description || null,
            logoUrl: logoUrl ?? null,
            ownerId: user.id,
          },
        });

        await tx.user.update({
          where: { id: user.id },
          data: { role: "SELLER" },
        });

        return createdStore;
      });

      return NextResponse.json({ store }, { status: 201 });
    } catch (error) {
      if (!isUniqueConstraintError(error)) {
        throw error;
      }

      const userStore = await prisma.store.findUnique({
        where: { ownerId: user.id },
        select: { id: true },
      });

      if (userStore) {
        return NextResponse.json(
          { message: "Ya tienes una tienda creada." },
          { status: 409 },
        );
      }

      if (attempt === 2) {
        return NextResponse.json(
          { message: "No se pudo reservar el nombre de la tienda. Inténtalo otra vez." },
          { status: 409 },
        );
      }
    }
  }

  return NextResponse.json(
    { message: "No se pudo crear la tienda. Inténtalo otra vez." },
    { status: 409 },
  );
}
