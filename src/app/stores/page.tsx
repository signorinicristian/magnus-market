import { connection } from "next/server";
import StoreCard, { type StoreCardData } from "@/components/store/StoreCard";
import { prisma } from "@/lib/prisma";

export default async function StoresPage() {
  await connection();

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

  const storeCards: StoreCardData[] = stores.map((store) => ({
    id: store.id,
    name: store.name,
    slug: store.slug,
    description: store.description,
    logoUrl: store.logoUrl,
    productsCount: store._count.products,
    followersCount: store._count.followers,
  }));

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-purpura">
          Magnus Market
        </p>
        <h1 className="font-display text-3xl font-semibold text-purpura sm:text-4xl">
          Tiendas
        </h1>
        <p className="mt-3 max-w-2xl text-carbon/75">
          Explora las tiendas y descubre propuestas de vendedores independientes.
        </p>
      </header>

      {storeCards.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {storeCards.map((store) => (
            <StoreCard key={store.id} store={store} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-oro/50 bg-travertino/40 p-6 text-carbon/75">
          Todavía no hay tiendas disponibles.
        </p>
      )}
    </main>
  );
}
