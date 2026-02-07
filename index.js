"use strict";

const token = process.env.WHATSAPP_TOKEN;
const verify_token = process.env.VERIFY_TOKEN || "random_string_for_verification"; 

const express = require("express");
const body_parser = require("body-parser");
const axios = require("axios").default;
const app = express().use(body_parser.json());

// Check if tokens are present
if (!token) {
  console.warn("WARNING: WHATSAPP_TOKEN is not set in environment variables.");
}

app.listen(process.env.PORT || 1337, () => console.log("webhook is listening"));

// Verification Endpoint (for Meta)
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode && token) {
    if (mode === "subscribe" && token === verify_token) {
      console.log("WEBHOOK_VERIFIED");
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400); // Bad Request if parameters are missing
  }
});

// Message Handler Endpoint
app.post("/webhook", (req, res) => {
  const body = req.body;

  console.log("Incoming webhook:", JSON.stringify(body, null, 2));

  if (body.object) {
    if (
      body.entry &&
      body.entry[0].changes &&
      body.entry[0].changes[0].value.messages &&
      body.entry[0].changes[0].value.messages[0]
    ) {
      const phone_number_id =
        body.entry[0].changes[0].value.metadata.phone_number_id;
      const from = body.entry[0].changes[0].value.messages[0].from;
      const msg_body = body.entry[0].changes[0].value.messages[0].text.body;

      console.log(`Received message from ${from}: ${msg_body}`);

      // Reply using axios
      axios({
        method: "POST",
        url: `https://graph.facebook.com/v17.0/${phone_number_id}/messages?access_token=${token}`,
        data: {
          messaging_product: "whatsapp",
          to: from,
          text: { body: `Hello! I received your message: "${msg_body}"` },
        },
        headers: { "Content-Type": "application/json" },
      })
      .then((response) => {
        console.log("Message sent successfully:", response.data);
      })
      .catch((error) => {
          console.error("Error sending message:", error.response ? error.response.data : error.message);
      });

      res.sendStatus(200);
    } else {
      res.sendStatus(404);
    }
  } else {
      // Not a WhatsApp API event
      res.sendStatus(404);
  }
});

app.get("/", (req, res) => {
  res.send("WhatsApp Bot is running!");
});
