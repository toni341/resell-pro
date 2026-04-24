import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
  apiVersion: "2026-03-25.dahlia",
  typescript: true,
});

type CreateCheckoutSessionInput = {
  userId: string;
  customerEmail: string;
  priceId?: string;
};

export async function createSubscriptionCheckoutSession({
  userId,
  customerEmail,
  priceId = process.env.STRIPE_PRICE_PRO,
}: CreateCheckoutSessionInput) {
  if (!priceId) {
    throw new Error("Missing STRIPE_PRICE_PRO price id.");
  }

  return stripe.checkout.sessions.create({
    mode: "subscription",
    success_url: `${process.env.NEXTAUTH_URL}/dashboard/settings?checkout=success`,
    cancel_url: `${process.env.NEXTAUTH_URL}/dashboard/settings?checkout=cancel`,
    customer_email: customerEmail,
    client_reference_id: userId,
    metadata: {
      userId,
      priceId,
    },
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
  });
}

export async function createCustomerPortalSession(customerId: string) {
  if (!customerId) {
    throw new Error("Missing Stripe customer id.");
  }

  return stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url:
      process.env.STRIPE_PORTAL_RETURN_URL ?? `${process.env.NEXTAUTH_URL}/dashboard/settings`,
  });
}
