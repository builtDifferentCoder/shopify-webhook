const express = require("express");
const app = express();
const PORT = 3000;

app.use(express.json());

// Route to catch product creation webhooks
app.post("/webhook/products/create", (req, res) => {
  console.log("--- RECEIVED PRODUCTS/CREATE WEBHOOK ---");
  console.log(JSON.stringify(req.body, null, 2));
  res.status(200).send("Webhook received successfully");
});

// Route to catch product update webhooks
app.post("/webhook/products/update", (req, res) => {
  console.log("--- RECEIVED PRODUCTS/UPDATE WEBHOOK ---");
  console.log(JSON.stringify(req.body, null, 2));
  res.status(200).send("Webhook received successfully");
});

app.listen(PORT, () => {
  console.log(`Webhook listener running on port ${PORT}`);
});
