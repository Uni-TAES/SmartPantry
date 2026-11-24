import { z } from "zod";

export const quantitySchema = z
  .string()
  .trim()
  .min(1, "Quantity is required")
  .refine(
    (value) => {
      if (!value) return true;

      return (
        /^\d+(?:\.\d+)?$/.test(value) &&
        Number.isFinite(Number(value)) &&
        Number(value) > 0
      );
    },
    "Quantity must be a positive number",
  );

export const productSchema = z.object({
  categoryId: z.string().optional(),
  imageUrl: z.string().url().nullable().optional(),
  name: z.string().trim().min(1, "Name is required"),
  storage: z.string().trim().min(1, "Storage location is required"),
  quantity: quantitySchema,
  measurementUnit: z.string().trim().min(1, "Measurement unit is required"),
  expirationDate: z.date().nullable(),
});

export const createProductSchema = productSchema;

export type ProductFormData = z.infer<typeof productSchema>;
export type CreateProductData = z.infer<typeof createProductSchema>;
export type Product = ProductFormData & { id: string };