import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { IEventBusModuleService } from "@medusajs/framework/types"

export async function POST(
  req: MedusaRequest,
  res: MedusaResponse
): Promise<void> {
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  
  logger.info("🔔 Shopify Webhook hit successfully!")

  try {
    const eventService: IEventBusModuleService = req.scope.resolve(
      Modules.EVENT_BUS
    )

    const topic = (req.headers["x-shopify-topic"] as string) || "products-update"
    const shopifyData = req.body

    logger.info(`Shopify Event Topic: ${topic}`)

    await eventService.emit({
      name: `shopify.${topic.replace("/", "_")}`,
      data: shopifyData,
    })
  } catch (error:any) {
    logger.error("Error processing Shopify webhook:", error)
  }

  // Always return 200 OK instantly so Shopify stops retrying
  res.status(200).json({ success: true })
}