import Image from "next/image";
import Link from "next/link";

export type StoreCardData = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  productsCount: number;
  followersCount: number;
};

const numberFormatter = new Intl.NumberFormat("es-AR");

export default function StoreCard({ store }: { store: StoreCardData }) {
  const initial = store.name.trim().charAt(0).toLocaleUpperCase("es-AR") || "T";

  return (
    <Link
      className="block rounded-xl border border-oro/70 bg-travertino p-5 transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purpura"
      href={`/stores/${store.slug}`}
    >
      <div className="flex items-start gap-4">
        <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-oro/70 bg-marmol text-2xl font-semibold text-purpura">
          {store.logoUrl ? (
            <Image
              alt={`Logo de ${store.name}`}
              className="object-cover"
              fill
              sizes="64px"
              src={store.logoUrl}
            />
          ) : (
            <span aria-hidden="true">{initial}</span>
          )}
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold text-purpura">
            {store.name}
          </h2>
          <p className="mt-2 line-clamp-3 text-sm text-carbon/80">
            {store.description || "Descubre los productos de esta tienda."}
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-oro/40 pt-4 text-sm text-carbon/80">
        <span>
          <strong className="text-purpura">
            {numberFormatter.format(store.productsCount)}
          </strong>{" "}
          productos
        </span>
        <span>
          <strong className="text-purpura">
            {numberFormatter.format(store.followersCount)}
          </strong>{" "}
          seguidores
        </span>
      </div>
    </Link>
  );
}
