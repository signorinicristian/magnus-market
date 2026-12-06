import { connection } from "next/server";
import { redirect } from "next/navigation";
import SellerProductList, {
  type SellerProduct,
} from "@/components/seller/SellerProductList";
import Button from "@/components/ui/Button";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function SellerProductsPage() {
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true },
  });

  if (!store) {
    redirect("/seller");
  }

  const products = await prisma.product.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      images: {
        orderBy: { position: "asc" },
        select: { url: true, publicId: true },
      },
    },
  });

  const sellerProducts: SellerProduct[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price.toNumber(),
    stock: product.stock,
    active: product.active,
    categoryId: product.categoryId,
    categoryName: product.category.name,
    images: product.images,
  }));

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl text-purpura">
          Mis productos
        </h1>
        <Button href="/seller/products/new">Nuevo producto</Button>
      </header>
      <SellerProductList initialProducts={sellerProducts} />
    </main>
  );
}
