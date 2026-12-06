import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import ProductForm, {
  type EditableProduct,
} from "@/components/seller/ProductForm";
import Button from "@/components/ui/Button";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type EditSellerProductPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditSellerProductPage({
  params,
}: EditSellerProductPageProps) {
  await connection();
  const [{ id }, user] = await Promise.all([params, getCurrentUser()]);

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

  const [product, categories] = await Promise.all([
    prisma.product.findFirst({
      where: { id, storeId: store.id },
      include: {
        images: {
          orderBy: { position: "asc" },
          select: { url: true, publicId: true },
        },
      },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!product) {
    notFound();
  }

  const editableProduct: EditableProduct = {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price.toNumber(),
    stock: product.stock,
    categoryId: product.categoryId,
    active: product.active,
    images: product.images,
  };

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl text-purpura">Editar producto</h1>
        <Button href="/seller/products" variant="secondary">
          Volver a mis productos
        </Button>
      </header>
      <ProductForm categories={categories} product={editableProduct} />
    </main>
  );
}
