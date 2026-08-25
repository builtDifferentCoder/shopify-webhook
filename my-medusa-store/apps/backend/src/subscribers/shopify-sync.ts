import { 
  type SubscriberConfig, 
  type SubscriberArgs 
} from "@medusajs/framework"

export default async function shopifySyncHandler({
  event: { data },
}: SubscriberArgs <any>) {
  console.log("🔔 Shopify Sync Event Triggered!");
  console.log("Payload data received:", JSON.stringify(data, null, 2));

  // Day 1: We are capturing and logging the incoming Shopify event data.
  // Day 2 will hook this data into our Zod validation & Medusa workflow.
}

export const config: SubscriberConfig = {
  event: [
    "shopify.product_created", 
    "shopify.product_updated",
    "shopify.inventory_updated"
  ],
}