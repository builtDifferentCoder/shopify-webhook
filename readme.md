# Shopify Webhook Integration Task

This repository contains the implementation and verification logs for the initial Shopify integration task, establishing a secure development environment, API authentication, and real-time webhook event listening.

---

## 🛠️ Implementation Steps

### 1. Shopify Partner & Store Setup
* **Partners Account:** Created and configured via the Shopify Partners portal.
* **Development Store:** Launched a test store to manage dummy products.
* **Test Products:** Added 3–5 sample products complete with variants (sizes/colors) and product images.
* **Custom App & API Credentials:** Generated a Shopify Custom App and secured the **Admin API Access Token** (`shpat_...`) for programmatic access.

### 2. Local Tunneling & Webhook Integration
* **Local Listener:** Built a lightweight Node.js and Express server running on port `3000` to handle incoming HTTP POST requests from Shopify.
* **Tunneling Service:** Utilized **ngrok** to expose the local server securely to the internet via an HTTPS URL.
* **Event Subscriptions:** Registered webhooks for two core product events inside the Shopify Custom App dashboard:
  * `products/create` -> Routed to `/webhook/products-create`
  * `products/update` -> Routed to `/webhook/products-update`

---

## 📂 Captured Payload Logs
The raw JSON payloads received from Shopify during testing are stored in the following files:
* `create-payload-logs.json` — Captured when a new product was added to the Shopify store.
* `update-payload-logs.json` — Captured when an existing product's details were modified and saved.

---

## 🚀 Running Locally (For Review)
1. Install dependencies:
   ```bash
   npm install