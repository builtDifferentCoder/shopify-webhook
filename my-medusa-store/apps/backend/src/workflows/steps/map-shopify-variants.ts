import {
  createStep,
  StepResponse,
} from "@medusajs/framework/workflows-sdk";

import type { ShopifyProductPayload } from "../utils/shopify-validator";

export const mapShopifyVariantsStep = createStep(
  "map-shopify-variants",
  async (product: ShopifyProductPayload) => {
    const variants = (product.variants ?? []).map((variant) => ({
      shopifyId: String(variant.id),
      title: variant.title ?? "Default Variant",
      price: Number(variant.price),
      inventoryQuantity: variant.inventory_quantity ?? 0,
    }));

    return new StepResponse(variants);
  }
);