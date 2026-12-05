import type { Prisma } from "@/generated/prisma/client";

export async function recalcProductRating(
  tx: Prisma.TransactionClient,
  productId: string,
): Promise<void> {
  const aggregate = await tx.review.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: { _all: true },
  });

  await tx.product.update({
    where: { id: productId },
    data: {
      ratingAvg: aggregate._avg.rating ?? 0,
      ratingCount: aggregate._count._all,
    },
  });
}
