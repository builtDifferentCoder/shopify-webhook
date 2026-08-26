import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { createProductsWorkflow } from "@medusajs/medusa/core-flows"

import type { ShopifyProductPayload } from "../utils/shopify-validator"

type MappedVariant = {
  shopifyId: string
  title: string
  price: number
  inventoryQuantity: number
}

export type ResolvedVariant = MappedVariant & {
  medusaProductId: string
  medusaVariantId: string
  inventoryItemId: string | null
}

type StepInput = {
  product: ShopifyProductPayload
  variants: MappedVariant[]
}

// Explicit discriminated union so TS keeps `productId` narrowed to the
// `created: true` branch instead of collapsing both StepResponse calls
// into a flattened `{ created: boolean }`.
type CompensationData =
  | { created: false }
  | { created: true; productId: string }

export const findOrCreateShopifyProductStep = createStep(
  "find-or-create-shopify-product",
  async (input: StepInput, { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)

    const shopifyProductId = String(input.product.id)

    // 1. Look for a Medusa product already linked to this Shopify product,
    //    via metadata (NOT sku — Shopify sku is frequently null, as in your test store).
    const { data: existingProducts } = await query.graph({
      entity: "product",
      fields: [
        "id",
        "title",
        "variants.id",
        "variants.metadata",
        "variants.inventory_items.inventory_item_id",
      ],
      filters: {
        metadata: { shopify_product_id: shopifyProductId },
      } as any,
    })

    if (existingProducts.length > 0) {
      const product = existingProducts[0] as any

      const resolved: ResolvedVariant[] = input.variants
        .map((v) => {
          const match = product.variants?.find(
            (pv: any) => pv.metadata?.shopify_variant_id === v.shopifyId
          )

          if (!match) {
            // This shouldn't normally happen (product exists but this specific
            // variant doesn't) but log it loudly instead of failing silently.
            logger.error(
              `Product ${product.id} exists but no Medusa variant is linked to Shopify variant ${v.shopifyId}. New variants added in Shopify after initial sync aren't auto-created yet.`
            )
          }

          return {
            ...v,
            medusaProductId: product.id,
            medusaVariantId: match?.id,
            inventoryItemId: match?.inventory_items?.[0]?.inventory_item_id ?? null,
          }
        })
        .filter((v) => !!v.medusaVariantId) as ResolvedVariant[]

      logger.info(
        `Matched Shopify product ${shopifyProductId} to existing Medusa product ${product.id}`
      )

      const compensationData: CompensationData = { created: false }
      return new StepResponse(resolved, compensationData)
    }

    // 2. No existing product — create it, stamping Shopify IDs into metadata
    //    so every future sync for this product can find it again.
    logger.info(
      `No Medusa product found for Shopify product ${shopifyProductId}. Creating it.`
    )

    const stockLocationModule = container.resolve(Modules.STOCK_LOCATION)
    const [defaultLocation] = await stockLocationModule.listStockLocations(
      {},
      { take: 1 }
    )

    if (!defaultLocation) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "No stock location exists in this store. Create one in Admin > Settings > Locations before syncing products."
      )
    }

    const { data: shippingProfiles } = await query.graph({
      entity: "shipping_profile",
      fields: ["id"],
      pagination: { take: 1 },
    } as any)

    const shippingProfileId = shippingProfiles[0]?.id

    if (!shippingProfileId) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "No shipping profile exists in this store. Create one in Admin > Settings > Location & Shipping before syncing products."
      )
    }

    const salesChannelModule = container.resolve(Modules.SALES_CHANNEL)
    const [defaultSalesChannel] = await salesChannelModule.listSalesChannels(
      {},
      { take: 1 }
    )

    // NOTE: We use a single generic "Variant" option here because we don't have
    // visibility into your shopifyProductSchema's option1/option2/option3 shape.
    // If your schema exposes Shopify's real `options` array (Color, Size, etc.),
    // swap this out to map those properly instead of using variant title as the value.
    const { result: createResult } = await createProductsWorkflow(container).run({
      input: {
        products: [
          {
            title: input.product.title,
            // No handle field in your zod schema — Medusa auto-generates
            // one from the title (slugified) when omitted.
            status: "published",
            metadata: {
              shopify_product_id: shopifyProductId,
            },
            shipping_profile_id: shippingProfileId,
            ...(defaultSalesChannel
              ? { sales_channels: [{ id: defaultSalesChannel.id }] }
              : {}),
            options: [
              {
                title: "Variant",
                values: input.variants.map((v) => v.title),
              },
            ],
            variants: input.variants.map((v) => ({
              title: v.title,
              sku: `shopify-${v.shopifyId}`,
              manage_inventory: true,
              metadata: {
                shopify_variant_id: v.shopifyId,
              },
              options: {
                Variant: v.title,
              },
              prices: [
                {
                  amount: v.price,
                  currency_code: "usd",
                },
              ],
            })),
          },
        ],
      },
    })

    const createdProduct = createResult[0] as any

    // Re-fetch with inventory_items linked — createProductsWorkflow's return
    // shape doesn't reliably include the inventory_item_id link.
    const { data: refetched } = await query.graph({
      entity: "product",
      fields: [
        "id",
        "variants.id",
        "variants.metadata",
        "variants.inventory_items.inventory_item_id",
      ],
      filters: { id: createdProduct.id } as any,
    })

    const product = refetched[0] as any

    const resolved: ResolvedVariant[] = input.variants.map((v) => {
      const match = product.variants?.find(
        (pv: any) => pv.metadata?.shopify_variant_id === v.shopifyId
      )
      return {
        ...v,
        medusaProductId: product.id,
        medusaVariantId: match?.id,
        inventoryItemId: match?.inventory_items?.[0]?.inventory_item_id ?? null,
      }
    })

    logger.info(
      `Created Medusa product ${product.id} for Shopify product ${shopifyProductId}`
    )

    const compensationData: CompensationData = {
      created: true,
      productId: product.id,
    }

    return new StepResponse(resolved, compensationData)
  },
  // Compensation: if a later step in the workflow fails, clean up the product
  // we just created so retries don't pile up duplicate "coffee mug" products.
  async (compensationData: CompensationData | undefined, { container }) => {
    if (!compensationData?.created) {
      return
    }
    const productModule = container.resolve(Modules.PRODUCT)
    await productModule.deleteProducts([compensationData.productId])
  }
)