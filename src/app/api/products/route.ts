import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validations";

const productSorts = ["newest", "price-asc", "price-desc", "rating"] as const;
type ProductSort = (typeof productSorts)[number];

function getPriceFilter(value: string | null): number | undefined {
  if (value === null || value.trim() === "") {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const minPriceParam = searchParams.get("minPrice");
  const maxPriceParam = searchParams.get("maxPrice");
  const minPrice = getPriceFilter(minPriceParam);
  const maxPrice = getPriceFilter(maxPriceParam);

  if (
    (minPriceParam !== null && minPrice === undefined) ||
    (maxPriceParam !== null && maxPrice === undefined) ||
    (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
  ) {
    return NextResponse.json(
      { message: "Los filtros de precio no son válidos." },
      { status: 400 },
    );
  }

  const sortParam = searchParams.get("sort") ?? "newest";
  if (!productSorts.includes(sortParam as ProductSort)) {
    return NextResponse.json(
      { message: "El orden solicitado no es válido." },
      { status: 400 },
    );
  }

  const query = searchParams.get("search")?.trim();
  const categoryId = searchParams.get("categoryId");
  const storeId = searchParams.get("storeId");
  const products = await prisma.product.findMany({
    where: {
      active: true,
      ...(categoryId ? { categoryId } : {}),
      ...(storeId ? { storeId } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? {
            price: {
              ...(minPrice !== undefined
                ? { gte: new Prisma.Decimal(minPrice) }
                : {}),
              ...(maxPrice !== undefined
                ? { lte: new Prisma.Decimal(maxPrice) }
                : {}),
            },
          }
        : {}),
    },
    orderBy:
      sortParam === "price-asc"
        ? { price: "asc" }
        : sortParam === "price-desc"
          ? { price: "desc" }
          : sortParam === "rating"
            ? { ratingAvg: "desc" }
            : { createdAt: "desc" },
    include: {
      images: {
        orderBy: { position: "asc" },
        take: 1,
        select: { id: true, url: true, publicId: true, position: true },
      },
      category: { select: { id: true, name: true, slug: true } },
      store: { select: { id: true, name: true, slug: true } },
    },
  });

  return NextResponse.json({
    products: products.map((product) => ({
      ...product,
      price: product.price.toNumber(),
      ratingAvg: product.ratingAvg.toNumber(),
    })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { message: "Debes iniciar sesión para crear un producto." },
      { status: 401 },
    );
  }

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true },
  });

  if (!store) {
    return NextResponse.json(
      { message: "Debes crear una tienda antes de publicar productos." },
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
  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
    select: { id: true },
  });

  if (!category) {
    return NextResponse.json(
      { message: "La categoría seleccionada no existe." },
      { status: 400 },
    );
  }

  const product = await prisma.$transaction((tx) =>
    tx.product.create({
      data: {
        name: data.name,
        description: data.description,
        price: new Prisma.Decimal(data.price),
        stock: data.stock,
        active: data.active ?? true,
        categoryId: data.categoryId,
        storeId: store.id,
        images: {
          create: data.images.map((image, position) => ({
            ...image,
            position,
          })),
        },
      },
      include: { images: { orderBy: { position: "asc" } } },
    }),
  );

  return NextResponse.json(
    {
      product: {
        ...product,
        price: product.price.toNumber(),
        ratingAvg: product.ratingAvg.toNumber(),
      },
    },
    { status: 201 },
  );
}
