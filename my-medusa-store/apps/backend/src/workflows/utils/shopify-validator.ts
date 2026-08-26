import { z } from "@medusajs/framework/zod";

export const shopifyProductSchema = z.object({
  id: z.union([z.number(), z.string()]),

  title: z.string().min(1),

  variants: z.array(
    z.object({
      id: z.union([z.number(), z.string()]),

      title: z.string().optional(),

      price: z
        .string()
        .regex(/^\d+(\.\d{1,2})?$/, "Invalid price format"),

      inventory_quantity: z
        .number()
        .int()
        .nonnegative()
        .optional(),
    })
  ),
});

export type ShopifyProductPayload = z.infer<
  typeof shopifyProductSchema
>;