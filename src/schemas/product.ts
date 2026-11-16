import { z } from "zod";

export const productSchema = z.object({
  id: z.string(),
  categoryId: z.string().optional(),
  imageUrl: z.string().url().nullable().optional(),
  name: z.string().trim().min(1, "Name is required"),
  storage: z.union([
    z.string().trim().min(1, "Storage location is required"),
    z.number(),
  ]),
  quantity: z.union([
    z.string().trim().min(1, "Quantity is required"),
    z.number().positive("Quantity must be greater than zero"),
  ]),
  measurementUnit: z.string().trim().min(1, "Measurement unit is required"),
  expirationDate: z.date().nullable(),
});

export const createProductSchema = productSchema.omit({
  id: true,
});

export type CreateProductData = z.infer<typeof createProductSchema>;

export type Product = z.infer<typeof productSchema>;
