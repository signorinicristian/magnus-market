import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type FollowRouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  _request: Request,
  { params }: FollowRouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  }

  const { id: storeId } = await params;
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, ownerId: true },
  });

  if (!store) {
    return NextResponse.json({ message: "Store not found" }, { status: 404 });
  }

  if (store.ownerId === user.id) {
    return NextResponse.json(
      { message: "You cannot follow your own store" },
      { status: 403 },
    );
  }

  await prisma.storeFollow.upsert({
    where: {
      userId_storeId: {
        userId: user.id,
        storeId,
      },
    },
    create: {
      userId: user.id,
      storeId,
    },
    update: {},
  });

  const followersCount = await prisma.storeFollow.count({
    where: { storeId },
  });

  return NextResponse.json({ following: true, followersCount });
}

export async function DELETE(
  _request: Request,
  { params }: FollowRouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  }

  const { id: storeId } = await params;
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true },
  });

  if (!store) {
    return NextResponse.json({ message: "Store not found" }, { status: 404 });
  }

  await prisma.storeFollow.deleteMany({
    where: {
      userId: user.id,
      storeId,
    },
  });

  const followersCount = await prisma.storeFollow.count({
    where: { storeId },
  });

  return NextResponse.json({ following: false, followersCount });
}
