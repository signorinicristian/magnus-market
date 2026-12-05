import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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

export function PUT() {
  return NextResponse.json({ message: "Not implemented" }, { status: 501 });
}
