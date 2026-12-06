import { v2 as cloudinary } from "cloudinary";

type CloudinarySettings = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

export function configureCloudinary(): CloudinarySettings {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary environment variables are not configured.");
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return { cloudName, apiKey, apiSecret };
}

export function isCloudinaryUrl(url: string): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  return Boolean(
    cloudName &&
      url.startsWith(`https://res.cloudinary.com/${cloudName}/`),
  );
}

export async function deleteImage(publicId: string) {
  if (!publicId.trim()) {
    throw new Error("A Cloudinary public ID is required.");
  }

  configureCloudinary();
  return cloudinary.uploader.destroy(publicId);
}

export { cloudinary };
