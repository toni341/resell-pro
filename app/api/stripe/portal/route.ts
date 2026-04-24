import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { createCustomerPortalSession } from "@/lib/stripe";
import { User } from "@/models/User";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectToDatabase();
  const user = await User.findById(session.user.id).select("stripeCustomerId").lean<{ stripeCustomerId?: string }>();

  if (!user?.stripeCustomerId) {
    return NextResponse.json(
      { error: "Nessun customer Stripe collegato al tuo account." },
      { status: 404 }
    );
  }

  try {
    const portalSession = await createCustomerPortalSession(user.stripeCustomerId);
    return NextResponse.json({ url: portalSession.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not open billing portal.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
