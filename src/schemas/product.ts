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
  id: z.string(),
  categoryId: z.string().optional(),
  name: z.string().trim().min(1, "Name is required"),
  storage: z.string().trim().min(1, "Storage location is required"),
  quantity: quantitySchema,
  measurementUnit: z.string().trim().min(1, "Measurement unit is required"),
  expirationDate: z.date().nullable(),
  imageUrl: z.string().nullable(),
});

export type ProductFormData = z.infer<typeof productSchema>;
export type Product = ProductFormData
export type CreateProductData = ProductFormData