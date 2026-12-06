import { connection } from "next/server";
import { redirect } from "next/navigation";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import StoreForm from "@/components/seller/StoreForm";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function SellerPage() {
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: {
        select: {
          followers: true,
          products: { where: { active: true } },
        },
      },
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="mb-8 text-center font-display text-3xl text-purpura">
        Panel de vendedor
      </h1>
      {store ? (
        <Card className="mx-auto max-w-2xl">
          <h2 className="font-display text-2xl text-purpura">{store.name}</h2>
          <dl className="my-6 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm text-carbon/70">Seguidores</dt>
              <dd className="text-xl font-semibold">{store._count.followers}</dd>
            </div>
            <div>
              <dt className="text-sm text-carbon/70">Productos activos</dt>
              <dd className="text-xl font-semibold">{store._count.products}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-3">
            <Button href={`/stores/${store.slug}`} variant="secondary">
              Ver tienda pública
            </Button>
            <Button href="/seller/products">Administrar productos</Button>
          </div>
        </Card>
      ) : (
        <section>
          <h2 className="mb-4 text-center font-display text-xl text-purpura">
            Crea tu tienda
          </h2>
          <StoreForm />
        </section>
      )}
    </main>
  );
}
