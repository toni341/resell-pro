import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectToDatabase();

  const user = await User.findById(session.user.id)
    .select("subscriptionPlan credits stripeCustomerId stripeSubscriptionId")
    .lean<{
      subscriptionPlan?: "free" | "pro";
      credits?: number;
      stripeCustomerId?: string;
      stripeSubscriptionId?: string;
    }>();

  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const plan = user.subscriptionPlan ?? "free";
  const isPro = plan === "pro";

  return NextResponse.json({
    plan,
    isPro,
    credits: user.credits ?? 0,
    hasStripeCustomer: Boolean(user.stripeCustomerId),
    hasStripeSubscription: Boolean(user.stripeSubscriptionId),
  });
}
