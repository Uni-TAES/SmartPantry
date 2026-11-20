import { z } from "zod";

export const shoppingItemSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    quantity: z
      .number({ error: "Quantity must be a number" })
      .positive("Quantity must be greater than zero")
      .nullable(),
    unit: z.string().trim(),
  })
  .refine((item) => item.unit === "" || item.quantity !== null, {
    message: "Enter a quantity for the unit",
    path: ["unit"],
  });