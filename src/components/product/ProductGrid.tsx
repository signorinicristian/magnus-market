import Image from "next/image";
import Link from "next/link";

export type ProductGridItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  ratingAvg: number;
  ratingCount: number;
  imageUrl: string | null;
};

const priceFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

export default function ProductGrid({
  products,
}: {
  products: ProductGridItem[];
}) {
  if (products.length === 0) {
    return (
      <p className="rounded-xl border border-oro/50 bg-travertino/40 p-6 text-carbon/75">
        Esta tienda todavía no tiene productos disponibles.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <article
          className="overflow-hidden rounded-xl border border-oro/70 bg-travertino"
          key={product.id}
        >
          <Link className="group block" href={`/products/${product.id}`}>
            <div className="relative aspect-square overflow-hidden bg-marmol">
              {product.imageUrl ? (
                <Image
                  alt={product.name}
                  className="object-cover transition duration-300 group-hover:scale-105"
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  src={product.imageUrl}
                />
              ) : (
                <div className="flex size-full items-center justify-center text-sm text-carbon/60">
                  Sin imagen
                </div>
              )}
            </div>
            <div className="space-y-2 p-4">
              <h3 className="font-display text-lg font-semibold text-purpura">
                {product.name}
              </h3>
              <p className="line-clamp-2 min-h-10 text-sm text-carbon/75">
                {product.description}
              </p>
              <p className="font-semibold text-purpura">
                {priceFormatter.format(product.price)}
              </p>
              <p className="text-sm text-carbon/75">
                {product.ratingAvg.toFixed(1)} de 5 ({product.ratingCount}{" "}
                {product.ratingCount === 1 ? "opinión" : "opiniones"})
              </p>
            </div>
          </Link>
        </article>
      ))}
    </div>
  );
}
