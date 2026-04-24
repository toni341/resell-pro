import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";
import { sendWelcomeSellerEmail } from "@/lib/resend";

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  marketingConsent: z.literal(true),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Dati registrazione non validi." }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const name = parsed.data.name ?? "";

    await connectToDatabase();

    const existing = await User.findOne({ email }).select("_id").lean();
    if (existing) {
      return NextResponse.json({ error: "Email gia registrata. Prova ad accedere." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    await User.create({
      email,
      name,
      passwordHash,
      marketingConsent: true,
      marketingConsentAt: new Date(),
      credits: 5,
      subscriptionPlan: "free",
    });

    // Non bloccare la registrazione se il provider email e' temporaneamente indisponibile.
    try {
      await sendWelcomeSellerEmail(email, name || "seller");
    } catch (emailError) {
      console.error("[register] welcome email failed", emailError);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message.includes("querySrv ENOTFOUND") || message.includes("MONGODB_URI")) {
      return NextResponse.json(
        {
          error:
            "Connessione database non riuscita. Controlla MONGODB_URI in .env.local (host/cluster non raggiungibile).",
        },
        { status: 500 }
      );
    }

    if (message.toLowerCase().includes("bad auth") || message.toLowerCase().includes("authentication failed")) {
      return NextResponse.json(
        {
          error:
            "Connessione database fallita: utente/password MongoDB non validi. Verifica le credenziali nel MONGODB_URI.",
        },
        { status: 500 }
      );
    }

    if (
      message.toLowerCase().includes("server selection timed out") ||
      message.toLowerCase().includes("timed out")
    ) {
      return NextResponse.json(
        {
          error:
            "Connessione database in timeout. Controlla Network Access su MongoDB Atlas (whitelist IP) e stato cluster.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: `Registrazione non riuscita per errore server: ${message || "errore sconosciuto"}` },
      { status: 500 }
    );
  }
}
