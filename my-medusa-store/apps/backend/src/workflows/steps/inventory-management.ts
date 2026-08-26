import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

import type { ResolvedVariant } from "./find-or-create-shopify-product"

export const inventoryManagementStep = createStep(
  "inventory-management",
  async (variants: ResolvedVariant[], { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const inventoryModule = container.resolve(Modules.INVENTORY)
    const stockLocationModule = container.resolve(Modules.STOCK_LOCATION)

    logger.info(`📦 Managing inventory levels for ${variants.length} variant(s)...`)

    const [defaultLocation] = await stockLocationModule.listStockLocations({}, { take: 1 })

    if (!defaultLocation) {
      logger.error("No stock location found in this store.")
      return new StepResponse({ success: false })
    }

    const locationId = defaultLocation.id

    for (const variant of variants) {
      const stockQty = variant.inventoryQuantity

      if (!variant.inventoryItemId) {
        logger.error(`Skipping inventory update — no linked inventory item for Shopify ID: ${variant.shopifyId}`)
        continue
      }

      // Check whether a level already exists at this location for this item.
      const { data: inventoryLevels } = await query.graph({
        entity: "inventory_level",
        fields: ["id", "inventory_item_id", "stocked_quantity", "location_id"],
        filters: {
          inventory_item_id: variant.inventoryItemId,
          location_id: locationId,
        } as any,
      })

      if (inventoryLevels[0]) {
        await inventoryModule.updateInventoryLevels([
          {
            inventory_item_id: variant.inventoryItemId,
            location_id: locationId,
            stocked_quantity: stockQty,
          },
        ])
        logger.info(`Updated inventory level to ${stockQty} for Shopify Variant ID: ${variant.shopifyId}`)
      } else {
        await inventoryModule.createInventoryLevels([
          {
            inventory_item_id: variant.inventoryItemId,
            location_id: locationId,
            stocked_quantity: stockQty,
          },
        ])
        logger.info(`Created inventory level (${stockQty}) for Shopify Variant ID: ${variant.shopifyId}`)
      }
    }

    return new StepResponse({ success: true })
  }
)