import { z } from "zod";

export const productSchema = z.object({
  categoryId: z.string().optional(),
  name: z.string().trim().min(1, "Name is required"),
  storage: z.string().trim().min(1, "Storage location is required"),
  quantity: z.string().trim().min(1, "Quantity is required"),
  measurementUnit: z.string().trim().min(1, "Measurement unit is required"),
  expirationDate: z.date().nullable(),
});

export type ProductFormData = z.infer<typeof productSchema>;