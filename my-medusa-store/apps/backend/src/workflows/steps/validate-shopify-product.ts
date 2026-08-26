import {
  createStep,
  StepResponse,
} from "@medusajs/framework/workflows-sdk";

import { shopifyProductSchema } from "../utils/shopify-validator";
import type { ShopifyProductPayload } from "../utils/shopify-validator";

import { MedusaError } from "@medusajs/framework/utils";

export const validateShopifyProductStep = createStep(
  "validate-shopify-product",
  async (input: ShopifyProductPayload) => {
    const result = shopifyProductSchema.safeParse(input);

    if (!result.success) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Invalid Shopify product payload: ${result.error.message}`
      );
    }

    return new StepResponse(result.data);
  }
);