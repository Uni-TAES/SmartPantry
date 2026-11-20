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
  name: z.string().trim().min(1, "Name is required"),
  storage: z.string().trim().min(1, "Storage location is required"),
  quantity: quantitySchema,
  measurementUnit: z.string().trim().min(1, "Measurement unit is required"),
  expirationDate: z.date().nullable(),
  imageUrl: z.string().nullable().default(null),
  categoryId: z.string().optional(),
});

export type CreateProductData = z.input<typeof productSchema>;

export type Product = z.output<typeof productSchema> & {
  id: string;
};

export type ProductFormData = CreateProductData;