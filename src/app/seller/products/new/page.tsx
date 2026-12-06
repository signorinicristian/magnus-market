import { connection } from "next/server";
import { redirect } from "next/navigation";
import ProductForm from "@/components/seller/ProductForm";
import Button from "@/components/ui/Button";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NewSellerProductPage() {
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

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl text-purpura">Nuevo producto</h1>
        <Button href="/seller/products" variant="secondary">
          Volver a mis productos
        </Button>
      </header>
      <ProductForm categories={categories} />
    </main>
  );
}
