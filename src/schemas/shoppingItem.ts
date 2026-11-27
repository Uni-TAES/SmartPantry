import { z } from "zod";

const UNIT_PATTERN = /^\p{L}[\p{L}\s.'’/-]*$/u;

export const unitSchema = z
  .string()
  .trim()
  .refine((unit) => unit === "" || UNIT_PATTERN.test(unit), {
    message: "Unit must be text, without numbers",
  });

export const shoppingItemSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    quantity: z
      .number({ error: "Quantity must be a number" })
      .positive("Quantity must be greater than zero")
      .nullable(),
    unit: unitSchema,
  })
  .refine((item) => item.unit === "" || item.quantity !== null, {
    message: "Enter a quantity for the unit",
    path: ["unit"],
  });