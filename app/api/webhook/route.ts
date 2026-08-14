import { Webhooks } from "@dodopayments/nextjs";

export const POST = Webhooks({
  webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_KEY!,
  onPayload: async (payload) => {
    console.log("Webhook received:", payload.type);

    // Handle different webhook events
    switch (payload.type) {
      case "payment.succeeded":
        console.log("Payment succeeded:", payload.data);
        // Grant access to the product
        break;
      case "subscription.active":
        console.log("Subscription activated:", payload.data);
        // Update user subscription status
        break;
      case "subscription.cancelled":
        console.log("Subscription cancelled:", payload.data);
        // Revoke access
        break;
      case "subscription.on_hold":
        console.log("Subscription on hold:", payload.data);
        // Notify user to update payment method
        break;
      default:
        console.log("Unhandled webhook event:", payload.type);
    }
  },
});
