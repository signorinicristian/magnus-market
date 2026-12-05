import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalcProductRating } from "@/lib/utils";
import { reviewSchema } from "@/lib/validations";

export function GET() {
  return NextResponse.json({ message: "Not implemented" }, { status: 501 });
}

export async function POST(request: Request) {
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

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid review", errors: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const review = await prisma.$transaction(async (tx) => {
      const orderItem = await tx.orderItem.findFirst({
        where: {
          productId: parsed.data.productId,
          order: {
            userId: user.id,
            status: { in: ["PAID", "SHIPPED", "DELIVERED"] },
          },
          review: { is: null },
        },
        select: { id: true },
      });

      if (!orderItem) {
        return null;
      }

      const createdReview = await tx.review.create({
        data: {
          productId: parsed.data.productId,
          rating: parsed.data.rating,
          comment: parsed.data.comment,
          userId: user.id,
          orderItemId: orderItem.id,
        },
      });

      await recalcProductRating(tx, parsed.data.productId);
      return createdReview;
    });

    if (!review) {
      return NextResponse.json(
        { message: "A qualifying purchase without a review is required" },
        { status: 403 },
      );
    }

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { message: "A review already exists for this product" },
        { status: 409 },
      );
    }

    throw error;
  }
}
