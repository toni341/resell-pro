import { getServerSession } from "next-auth";
import { connectToDatabase } from "@/lib/db";
import { authOptions } from "@/lib/auth";
import { User } from "@/models/User";

export type SubscriptionCheckResult = {
  isPro: boolean;
  userId: string | null;
  plan: "free" | "pro" | null;
};

type CheckSubscriptionInput = {
  userId?: string;
};

export async function checkSubscription(
  input: CheckSubscriptionInput = {}
): Promise<SubscriptionCheckResult> {
  let userId = input.userId ?? null;

  if (!userId) {
    const session = await getServerSession(authOptions);
    userId = session?.user?.id ?? null;
  }

  if (!userId) {
    return { isPro: false, userId: null, plan: null };
  }

  await connectToDatabase();

  const user = await User.findById(userId)
    .select("subscriptionPlan")
    .lean<{ subscriptionPlan?: "free" | "pro" }>();

  const plan = user?.subscriptionPlan ?? "free";
  const isPro = plan === "pro";

  return {
    isPro,
    userId,
    plan,
  };
}
