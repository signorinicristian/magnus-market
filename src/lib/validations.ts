import { z } from "zod";

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export const storeSchema = z.object({
  name: z.string().trim().min(3).max(60),
  description: z.string().trim().max(500).nullable().optional(),
  logoUrl: z.string().url().nullable().optional(),
  logoPublicId: z.string().optional(),
});

const productImageSchema = z.object({
  url: z.string().url().refine(
    (url) => {
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      return Boolean(
        cloudName &&
          url.startsWith(`https://res.cloudinary.com/${cloudName}/`),
      );
    },
    { message: "La imagen debe pertenecer al Cloudinary configurado." },
  ),
  publicId: z.string().min(1),
});

export const productSchema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(5000),
  price: z.number().positive().max(99999999.99),
  stock: z.number().int().min(0),
  categoryId: z.string().min(1),
  active: z.boolean().optional(),
  images: z.array(productImageSchema).min(1).max(6),
});
