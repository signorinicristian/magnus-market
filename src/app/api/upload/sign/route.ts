import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { cloudinary, configureCloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { message: "Debes iniciar sesión para subir imágenes." },
      { status: 401 },
    );
  }

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true },
  });

  if (!store) {
    return NextResponse.json(
      { message: "Primero debes crear tu tienda para subir imágenes." },
      { status: 403 },
    );
  }

  let settings;
  try {
    settings = configureCloudinary();
  } catch {
    return NextResponse.json(
      { message: "El servicio de imágenes no está configurado." },
      { status: 500 },
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `magnus-market/${store.id}`;
  const signature = cloudinary.utils.api_sign_request(
    { folder, timestamp },
    settings.apiSecret,
  );

  return NextResponse.json({
    signature,
    timestamp,
    apiKey: settings.apiKey,
    cloudName: settings.cloudName,
    folder,
  });
}
