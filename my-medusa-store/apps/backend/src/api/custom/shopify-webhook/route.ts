import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"
import type { IEventBusModuleService } from "@medusajs/framework/types"

export async function POST(
  req: MedusaRequest,
  res: MedusaResponse
): Promise<void> {
  const logger = req.scope.resolve(
    ContainerRegistrationKeys.LOGGER
  )

  logger.info("🔔 Shopify Webhook hit successfully!")

  try {
    const eventService: IEventBusModuleService =
      req.scope.resolve(Modules.EVENT_BUS)

    const topic =
      (req.headers["x-shopify-topic"] as string) || ""

    const shopifyData = req.body

    logger.info(`Shopify Event Topic: ${topic}`)

    const eventMap: Record<string, string> = {
      "products/create": "shopify.product_created",
      "products/update": "shopify.product_updated",
      "inventory_levels/update": "shopify.inventory_updated",
    }

    const eventName = eventMap[topic]

    if (!eventName) {
      logger.warn(`Unhandled Shopify topic: ${topic}`)
      res.status(200).json({ success: true })
      return
    }

    await eventService.emit({
      name: eventName,
      data: shopifyData,
    })

    logger.info(`✅ Medusa event emitted: ${eventName}`)
  } catch (error: any) {
    logger.error(
      `Error processing Shopify webhook: ${error.message}`
    )
  }

  res.status(200).json({ success: true })
}