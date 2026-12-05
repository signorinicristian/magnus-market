import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalcProductRating } from "@/lib/utils";
import { reviewSchema } from "@/lib/validations";

type ReviewRouteContext = {
  params: Promise<{ id: string }>;
};

const reviewUpdateSchema = reviewSchema.pick({ rating: true, comment: true });

export async function PUT(request: Request, { params }: ReviewRouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = reviewUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid review", errors: parsed.error.issues },
      { status: 400 },
    );
  }

  const { id } = await params;
  const updated = await prisma.$transaction(async (tx) => {
    const existingReview = await tx.review.findFirst({
      where: { id, userId: user.id },
      select: { productId: true },
    });

    if (!existingReview) {
      return false;
    }

    const result = await tx.review.updateMany({
      where: { id, userId: user.id },
      data: parsed.data,
    });

    if (result.count === 0) {
      return false;
    }

    await recalcProductRating(tx, existingReview.productId);
    return true;
  });

  if (!updated) {
    return NextResponse.json({ message: "Review not found" }, { status: 404 });
  }

  return NextResponse.json({ message: "Review updated" });
}

export async function DELETE(
  _request: Request,
  { params }: ReviewRouteContext,
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await prisma.$transaction(async (tx) => {
    const existingReview = await tx.review.findFirst({
      where: { id, userId: user.id },
      select: { productId: true },
    });

    if (!existingReview) {
      return false;
    }

    const result = await tx.review.deleteMany({
      where: { id, userId: user.id },
    });

    if (result.count === 0) {
      return false;
    }

    await recalcProductRating(tx, existingReview.productId);
    return true;
  });

  if (!deleted) {
    return NextResponse.json({ message: "Review not found" }, { status: 404 });
  }

  return NextResponse.json({ message: "Review deleted" });
}
