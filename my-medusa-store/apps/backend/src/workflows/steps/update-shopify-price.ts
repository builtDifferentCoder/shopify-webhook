import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateProductVariantsWorkflow } from "@medusajs/medusa/core-flows"

import type { ResolvedVariant } from "./find-or-create-shopify-product"

export const updateShopifyPriceStep = createStep(
  "update-shopify-price",
  async (variants: ResolvedVariant[], { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

    logger.info(`💰 Writing actual variant prices to Medusa DB for ${variants.length} variant(s)...`)

    for (const variant of variants) {
      if (!variant.medusaVariantId) {
        logger.error(`Skipping price update — no linked Medusa variant for Shopify ID: ${variant.shopifyId}`)
        continue
      }

      await updateProductVariantsWorkflow(container).run({
        input: {
          product_variants: [
            {
              id: variant.medusaVariantId,
              prices: [
                {
                  amount: variant.price,
                  currency_code: "usd",
                },
              ],
            },
          ],
        },
      })

      logger.info(`Successfully synced price ${variant.price} for Shopify Variant ID: ${variant.shopifyId}`)
    }

    return new StepResponse({ success: true })
  }
)