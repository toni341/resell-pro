import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { connectToDatabase } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { User } from "@/models/User";

function getSubscriptionPlan(priceId?: string | null) {
  if (!priceId) return "free";
  if (priceId === process.env.STRIPE_PRICE_PRO) return "pro";
  return "free";
}

function getPriceIdFromSubscription(subscription: Stripe.Subscription) {
  const firstItem = subscription.items.data[0];
  return firstItem?.price?.id ?? null;
}

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Missing STRIPE_WEBHOOK_SECRET." },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  const signature = (await headers()).get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid webhook payload.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  await connectToDatabase();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    const update = {
      stripeCustomerId: session.customer?.toString(),
      stripeSubscriptionId: session.subscription?.toString(),
      subscriptionPlan: getSubscriptionPlan(session.metadata?.priceId),
    };

    if (session.metadata?.userId) {
      await User.findByIdAndUpdate(session.metadata.userId, update);
    } else if (session.customer_email) {
      await User.findOneAndUpdate({ email: session.customer_email }, update);
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;

    await User.findOneAndUpdate(
      { stripeCustomerId: subscription.customer.toString() },
      {
        subscriptionPlan: "free",
        stripeSubscriptionId: undefined,
      }
    );
  }

  if (event.type === "customer.subscription.updated") {
    const subscription = event.data.object as Stripe.Subscription;
    const isActive = subscription.status === "active" || subscription.status === "trialing";
    const priceId = getPriceIdFromSubscription(subscription);

    await User.findOneAndUpdate(
      { stripeCustomerId: subscription.customer.toString() },
      {
        subscriptionPlan: isActive ? getSubscriptionPlan(priceId) : "free",
        stripeSubscriptionId: isActive ? subscription.id : undefined,
      }
    );
  }

  return NextResponse.json({ received: true });
}
