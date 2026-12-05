import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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

export function POST() {
  return NextResponse.json({ message: "Not implemented" }, { status: 501 });
}
