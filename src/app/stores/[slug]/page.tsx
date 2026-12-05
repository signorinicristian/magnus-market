import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import ProductGrid, {
  type ProductGridItem,
} from "@/components/product/ProductGrid";
import FollowButton from "@/components/store/FollowButton";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type StorePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function StoreDetailPage({ params }: StorePageProps) {
  await connection();
  const { slug } = await params;
  const store = await prisma.store.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      description: true,
      logoUrl: true,
      _count: {
        select: { followers: true },
      },
      products: {
        where: { active: true },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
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
    notFound();
  }

  const user = await getCurrentUser();
  const existingFollow =
    user === null
      ? null
      : await prisma.storeFollow.findUnique({
          where: {
            userId_storeId: {
              userId: user.id,
              storeId: store.id,
            },
          },
          select: { userId: true },
        });

  const products: ProductGridItem[] = store.products.map((product) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price.toNumber(),
    ratingAvg: product.ratingAvg.toNumber(),
    ratingCount: product.ratingCount,
    imageUrl: product.images[0]?.url ?? null,
  }));
  const initial = store.name.trim().charAt(0).toLocaleUpperCase("es-AR") || "T";

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
      <section className="mb-10 flex flex-col gap-6 rounded-2xl border border-oro/70 bg-travertino p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-oro/70 bg-marmol text-4xl font-semibold text-purpura">
          {store.logoUrl ? (
            <Image
              alt={`Logo de ${store.name}`}
              className="object-cover"
              fill
              sizes="96px"
              src={store.logoUrl}
            />
          ) : (
            <span aria-hidden="true">{initial}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-semibold text-purpura sm:text-4xl">
            {store.name}
          </h1>
          <p className="mt-3 max-w-3xl whitespace-pre-line text-carbon/80">
            {store.description || "Descubre los productos de esta tienda."}
          </p>
          <p className="mt-4 text-sm font-medium text-purpura">
            {store._count.followers} seguidores
          </p>
        </div>
        <FollowButton
          initialCount={store._count.followers}
          initialFollowing={existingFollow !== null}
          isLoggedIn={user !== null}
          storeId={store.id}
        />
      </section>

      <section>
        <h2 className="mb-5 font-display text-2xl font-semibold text-purpura">
          Productos de {store.name}
        </h2>
        <ProductGrid products={products} />
      </section>
    </main>
  );
}
