import {
  type SubscriberConfig,
  type SubscriberArgs,
} from "@medusajs/framework";

import { syncShopifyProductWorkflow } from "../workflows/sync-shopify-product";

export default async function shopifySyncHandler({
  event: { data },
  container,
}: SubscriberArgs<any>) {
  console.log("🔔 Shopify Sync Event Triggered!");

  console.log(
    "Payload data received:",
    JSON.stringify(data, null, 2)
  );

  try {
    const { result } = await syncShopifyProductWorkflow(container).run({
      input: data,
    });

    console.log("✅ Shopify product synced:", result);
  } catch (error) {
    console.error("❌ Shopify sync failed:", error);
  }
}

export const config: SubscriberConfig = {
  event: [
    "shopify.product_created",
    "shopify.product_updated",
    "shopify.inventory_updated",
  ],
};