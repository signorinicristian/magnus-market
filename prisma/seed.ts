import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Product } from "../src/generated/prisma/client";

if (process.env.NODE_ENV === "production") {
  throw new Error("Database seeding is disabled in production.");
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to seed the database.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const categories = [
  { name: "Hogar", slug: "hogar" },
  { name: "Decoración", slug: "decoracion" },
  { name: "Indumentaria", slug: "indumentaria" },
  { name: "Accesorios", slug: "accesorios" },
  { name: "Arte y diseño", slug: "arte-y-diseno" },
];

async function clearDatabase() {
  await prisma.review.deleteMany();
  await prisma.message.deleteMany();
  await prisma.chatbotMessage.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.storeFollow.deleteMany();
  await prisma.product.deleteMany();
  await prisma.store.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  await clearDatabase();

  const categoryIds = new Map<string, string>();
  for (const category of categories) {
    const created = await prisma.category.create({ data: category });
    categoryIds.set(category.slug, created.id);
  }

  const passwordHashes = await Promise.all(
    Array.from({ length: 4 }, () => bcrypt.hash("Test1234", 12)),
  );

  const sellerOne = await prisma.user.create({
    data: {
      email: "ana@arcillasur.test",
      name: "Ana Martínez",
      passwordHash: passwordHashes[0],
      role: "SELLER",
    },
  });
  const sellerTwo = await prisma.user.create({
    data: {
      email: "lucas@nomadadiseno.test",
      name: "Lucas Fernández",
      passwordHash: passwordHashes[1],
      role: "SELLER",
    },
  });
  const buyerOne = await prisma.user.create({
    data: {
      email: "sofia@compras.test",
      name: "Sofía Gómez",
      passwordHash: passwordHashes[2],
      role: "BUYER",
    },
  });
  const buyerTwo = await prisma.user.create({
    data: {
      email: "mateo@compras.test",
      name: "Mateo Ruiz",
      passwordHash: passwordHashes[3],
      role: "BUYER",
    },
  });

  const storeOne = await prisma.store.create({
    data: {
      name: "Arcilla Sur",
      slug: "arcilla-sur",
      description: "Cerámica y objetos hechos a mano en pequeños talleres.",
      ownerId: sellerOne.id,
    },
  });
  const storeTwo = await prisma.store.create({
    data: {
      name: "Nómada Diseño",
      slug: "nomada-diseno",
      description: "Diseño textil y accesorios de producción independiente.",
      ownerId: sellerTwo.id,
    },
  });

  const productSeeds = [
    {
      name: "Mate de cerámica Luna",
      description: "Mate torneado a mano, esmaltado en tonos arena y apto para uso diario.",
      price: "28500.00",
      stock: 18,
      categorySlug: "hogar",
      storeId: storeOne.id,
      imageSeed: "mate-ceramica-luna",
      imageCount: 3,
    },
    {
      name: "Jarrón Bruma",
      description: "Jarrón de gres con acabado mate, ideal para flores secas o como pieza decorativa.",
      price: "42900.00",
      stock: 9,
      categorySlug: "decoracion",
      storeId: storeOne.id,
      imageSeed: "jarron-bruma",
      imageCount: 2,
    },
    {
      name: "Set de cuencos Oliva",
      description: "Juego de dos cuencos artesanales para servir y compartir.",
      price: "36700.00",
      stock: 14,
      categorySlug: "hogar",
      storeId: storeOne.id,
      imageSeed: "cuencos-oliva",
      imageCount: 2,
    },
    {
      name: "Lámpara de mesa Terracota",
      description: "Base cerámica artesanal con pantalla de lino natural.",
      price: "89500.00",
      stock: 6,
      categorySlug: "decoracion",
      storeId: storeOne.id,
      imageSeed: "lampara-terracota",
      imageCount: 3,
    },
    {
      name: "Plato de servir Costa",
      description: "Plato grande de gres esmaltado, hecho y terminado a mano.",
      price: "31900.00",
      stock: 12,
      categorySlug: "hogar",
      storeId: storeOne.id,
      imageSeed: "plato-costa",
      imageCount: 2,
    },
    {
      name: "Florero mini Alba",
      description: "Florero pequeño de cerámica para una rama o un detalle de mesa.",
      price: "19800.00",
      stock: 20,
      categorySlug: "arte-y-diseno",
      storeId: storeOne.id,
      imageSeed: "florero-mini-alba",
      imageCount: 2,
    },
    {
      name: "Bolso de lona Pampa",
      description: "Bolso amplio de lona de algodón con bolsillo interior y asas reforzadas.",
      price: "38900.00",
      stock: 16,
      categorySlug: "accesorios",
      storeId: storeTwo.id,
      imageSeed: "bolso-lona-pampa",
      imageCount: 3,
    },
    {
      name: "Bufanda de lana Merino",
      description: "Bufanda liviana de lana merino, tejida en telar en una serie limitada.",
      price: "52400.00",
      stock: 11,
      categorySlug: "indumentaria",
      storeId: storeTwo.id,
      imageSeed: "bufanda-merino",
      imageCount: 2,
    },
    {
      name: "Billetera de cuero Nativa",
      description: "Billetera compacta de cuero curtido vegetal con compartimentos para tarjetas.",
      price: "47600.00",
      stock: 13,
      categorySlug: "accesorios",
      storeId: storeTwo.id,
      imageSeed: "billetera-nativa",
      imageCount: 2,
    },
    {
      name: "Camisa de lino Horizonte",
      description: "Camisa de lino prelavado, corte relajado y confección local.",
      price: "68900.00",
      stock: 8,
      categorySlug: "indumentaria",
      storeId: storeTwo.id,
      imageSeed: "camisa-lino-horizonte",
      imageCount: 3,
    },
    {
      name: "Cuaderno artesanal Río",
      description: "Cuaderno cosido a mano con tapa texturada y papel ahuesado de 120 gramos.",
      price: "16400.00",
      stock: 25,
      categorySlug: "arte-y-diseno",
      storeId: storeTwo.id,
      imageSeed: "cuaderno-artesanal-rio",
      imageCount: 2,
    },
    {
      name: "Cinturón de cuero Sur",
      description: "Cinturón de cuero argentino con hebilla metálica y terminación artesanal.",
      price: "44900.00",
      stock: 10,
      categorySlug: "accesorios",
      storeId: storeTwo.id,
      imageSeed: "cinturon-cuero-sur",
      imageCount: 2,
    },
  ];

  const products: Product[] = [];
  for (const product of productSeeds) {
    const categoryId = categoryIds.get(product.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category: ${product.categorySlug}`);
    }

    products.push(
      await prisma.product.create({
        data: {
          name: product.name,
          description: product.description,
          price: product.price,
          stock: product.stock,
          storeId: product.storeId,
          categoryId,
          images: {
            create: Array.from({ length: product.imageCount }, (_, index) => {
              const seed =
                index === 0 ? product.imageSeed : `${product.imageSeed}-${index + 1}`;
              return {
                url: `https://picsum.photos/seed/${seed}/800/800`,
                publicId: `seed-${product.imageSeed}-${index + 1}`,
                position: index,
              };
            }),
          },
        },
      }),
    );
  }

  await prisma.storeFollow.createMany({
    data: [
      { userId: buyerOne.id, storeId: storeOne.id },
      { userId: buyerOne.id, storeId: storeTwo.id },
      { userId: buyerTwo.id, storeId: storeTwo.id },
    ],
  });

  const orderSeeds = [
    {
      buyerId: buyerOne.id,
      productIndexes: [0, 1],
      quantities: [1, 1],
      reviewProductIndexes: [0, 1],
      ratings: [5, 4],
      comments: ["Excelente terminación y muy lindo color.", "Llegó perfecto y queda muy bien."],
    },
    {
      buyerId: buyerTwo.id,
      productIndexes: [2, 3],
      quantities: [1, 1],
      reviewProductIndexes: [2],
      ratings: [3],
      comments: ["Buena calidad, tal como se describe."],
    },
    {
      buyerId: buyerOne.id,
      productIndexes: [4, 5],
      quantities: [2, 1],
      reviewProductIndexes: [4],
      ratings: [4],
      comments: ["Muy práctico y se nota el trabajo artesanal."],
    },
    {
      buyerId: buyerTwo.id,
      productIndexes: [6, 7],
      quantities: [1, 1],
      reviewProductIndexes: [6],
      ratings: [2],
      comments: ["Buen producto, aunque esperaba una tela un poco más gruesa."],
    },
    {
      buyerId: buyerOne.id,
      productIndexes: [8, 9],
      quantities: [1, 1],
      reviewProductIndexes: [8],
      ratings: [1],
      comments: ["El talle no me quedó bien."],
    },
    {
      buyerId: buyerTwo.id,
      productIndexes: [10, 11],
      quantities: [2, 1],
      reviewProductIndexes: [10, 11],
      ratings: [5, 3],
      comments: ["Muy buen papel para escribir.", "Cumple bien su función."],
    },
  ];

  for (const [orderIndex, orderSeed] of orderSeeds.entries()) {
    const lines = orderSeed.productIndexes.map((productIndex, lineIndex) => ({
      product: products[productIndex],
      quantity: orderSeed.quantities[lineIndex],
    }));
    const total = lines.reduce(
      (sum, line) => sum + Number(line.product.price) * line.quantity,
      0,
    );

    const order = await prisma.order.create({
      data: {
        userId: orderSeed.buyerId,
        status: "DELIVERED",
        total: total.toFixed(2),
        items: {
          create: lines.map((line) => ({
            productId: line.product.id,
            quantity: line.quantity,
            unitPrice: line.product.price,
          })),
        },
      },
      include: { items: true },
    });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        status: "APPROVED",
        amount: total.toFixed(2),
        mpPreferenceId: `seed-preference-${orderIndex + 1}`,
        mpPaymentId: `seed-payment-${orderIndex + 1}`,
      },
    });

    for (const [reviewIndex, productIndex] of orderSeed.reviewProductIndexes.entries()) {
      const product = products[productIndex];
      const orderItem = order.items.find((item) => item.productId === product.id);

      if (!orderItem) {
        throw new Error(`Order item missing for product ${product.name}`);
      }

      await prisma.review.create({
        data: {
          userId: orderSeed.buyerId,
          productId: product.id,
          orderItemId: orderItem.id,
          rating: orderSeed.ratings[reviewIndex],
          comment: orderSeed.comments[reviewIndex],
        },
      });
    }
  }

  for (const product of products) {
    const aggregate = await prisma.review.aggregate({
      where: { productId: product.id },
      _avg: { rating: true },
      _count: { _all: true },
    });

    await prisma.product.update({
      where: { id: product.id },
      data: {
        ratingAvg: aggregate._avg.rating ?? 0,
        ratingCount: aggregate._count._all,
      },
    });
  }

  console.log("Seed completed: 5 categories, 4 users, 2 stores, 12 products, 6 orders, 8 reviews.");
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
