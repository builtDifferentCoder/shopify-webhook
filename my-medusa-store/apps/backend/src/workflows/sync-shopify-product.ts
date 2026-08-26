import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";

import type { ShopifyProductPayload } from "./utils/shopify-validator";

import { validateShopifyProductStep } from "./steps/validate-shopify-product";
import { mapShopifyVariantsStep } from "./steps/map-shopify-variants";
import { findOrCreateShopifyProductStep } from "./steps/find-or-create-shopify-product";
import { updateShopifyPriceStep } from "./steps/update-shopify-price";
import { inventoryManagementStep } from "./steps/inventory-management";

export const syncShopifyProductWorkflow = createWorkflow(
  "sync-shopify-product",
  (input: ShopifyProductPayload) => {
    const validatedProduct = validateShopifyProductStep(input);

    const mappedVariants = mapShopifyVariantsStep(validatedProduct);

    // NEW: resolves the Shopify product/variants to real Medusa records,
    // creating them if this is the first time we've seen this Shopify product.
    // Everything downstream now works off real Medusa IDs instead of guessing via SKU.
    const resolvedVariants = findOrCreateShopifyProductStep({
      product: validatedProduct,
      variants: mappedVariants,
    });

    const priceUpdate = updateShopifyPriceStep(resolvedVariants);

    const inventoryUpdate = inventoryManagementStep(resolvedVariants);

    return new WorkflowResponse({
      product: validatedProduct,
      variants: resolvedVariants,
      priceUpdate,
      inventoryUpdate,
    });
  }
);