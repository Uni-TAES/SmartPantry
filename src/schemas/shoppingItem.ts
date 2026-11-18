import { z } from "zod";

export const shoppingItemSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  quantity: z.number().positive("Quantity must be greater than zero").nullable(),
  unit: z.string().trim(),
});