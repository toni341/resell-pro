import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";

type CheckStatus = "ok" | "missing" | "error";

function statusLabel(status: CheckStatus) {
  if (status === "ok") return "OK";
  if (status === "missing") return "MISSING";
  return "ERROR";
}

function statusVariant(status: CheckStatus): "default" | "destructive" | "secondary" | "outline" {
  if (status === "ok") return "secondary";
  if (status === "missing") return "outline";
  return "destructive";
}

function maskValue(value?: string) {
  if (!value) return "non impostata";
  if (value.length <= 8) return "impostata";
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

function envCheck(name: string): { status: CheckStatus; detail: string } {
  const value = process.env[name];
  return value
    ? { status: "ok", detail: `Variabile presente (${maskValue(value)})` }
    : { status: "missing", detail: "Variabile non trovata in ambiente" };
}

export default async function DashboardHealthPage() {
  const session = await getServerSession(authOptions);

  let dbStatus: CheckStatus = "ok";
  let dbDetail = "Connessione MongoDB pronta";
  try {
    await connectToDatabase();
    const state = mongoose.connection.readyState;
    if (state !== 1) {
      dbStatus = "error";
      dbDetail = `MongoDB non pronto (readyState=${state})`;
    }
  } catch (error) {
    dbStatus = "error";
    dbDetail = error instanceof Error ? error.message : "Errore sconosciuto DB";
  }

  const checks = [
    {
      key: "session",
      title: "Autenticazione sessione",
      status: session?.user?.id ? ("ok" as const) : ("missing" as const),
      detail: session?.user?.id
        ? `Sessione attiva per ${session.user.email ?? "utente"}`
        : "Nessuna sessione attiva. Esegui login.",
    },
    {
      key: "db",
      title: "MongoDB",
      status: dbStatus,
      detail: dbDetail,
    },
    {
      key: "nextauth-secret",
      title: "NEXTAUTH_SECRET",
      ...envCheck("NEXTAUTH_SECRET"),
    },
    {
      key: "nextauth-url",
      title: "NEXTAUTH_URL",
      ...envCheck("NEXTAUTH_URL"),
    },
    {
      key: "mongodb-uri",
      title: "MONGODB_URI",
      ...envCheck("MONGODB_URI"),
    },
    {
      key: "google-client-id",
      title: "GOOGLE_CLIENT_ID",
      ...envCheck("GOOGLE_CLIENT_ID"),
    },
    {
      key: "google-client-secret",
      title: "GOOGLE_CLIENT_SECRET",
      ...envCheck("GOOGLE_CLIENT_SECRET"),
    },
    {
      key: "photoroom-api-key",
      title: "PHOTOROOM_API_KEY",
      ...envCheck("PHOTOROOM_API_KEY"),
    },
    {
      key: "photoroom-bg",
      title: "PHOTOROOM_BG_COLOR_HEX",
      ...envCheck("PHOTOROOM_BG_COLOR_HEX"),
    },
    {
      key: "openai-api-key",
      title: "OPENAI_API_KEY",
      ...envCheck("OPENAI_API_KEY"),
    },
    {
      key: "stripe-publishable-key",
      title: "STRIPE_PUBLISHABLE_KEY",
      ...envCheck("STRIPE_PUBLISHABLE_KEY"),
    },
    {
      key: "stripe-secret-key",
      title: "STRIPE_SECRET_KEY",
      ...envCheck("STRIPE_SECRET_KEY"),
    },
    {
      key: "stripe-webhook-secret",
      title: "STRIPE_WEBHOOK_SECRET",
      ...envCheck("STRIPE_WEBHOOK_SECRET"),
    },
    {
      key: "stripe-price-pro",
      title: "STRIPE_PRICE_PRO",
      ...envCheck("STRIPE_PRICE_PRO"),
    },
    {
      key: "stripe-portal-return-url",
      title: "STRIPE_PORTAL_RETURN_URL",
      ...envCheck("STRIPE_PORTAL_RETURN_URL"),
    },
  ];

  const okCount = checks.filter((c) => c.status === "ok").length;
  const totalCount = checks.length;

  return (
    <main className="w-full space-y-6">
      <header className="space-y-2">
        <Badge variant="outline">Health Check</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">Stato integrazioni SaaS</h1>
        <p className="text-sm text-muted-foreground">
          Verifica rapida di sessione, database e chiavi necessarie al flusso marketplace.
        </p>
      </header>

      <Card>
        <CardContent className="p-4">
          <p className="text-sm">
            Stato complessivo:{" "}
            <span className="font-semibold">
              {okCount}/{totalCount} controlli OK
            </span>
          </p>
        </CardContent>
      </Card>

      <section className="grid gap-4 md:grid-cols-2">
        {checks.map((check) => (
          <Card key={check.key}>
            <CardHeader className="space-y-2">
              <CardTitle className="text-base">{check.title}</CardTitle>
              <CardDescription>{check.detail}</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant={statusVariant(check.status)}>{statusLabel(check.status)}</Badge>
            </CardContent>
          </Card>
        ))}
      </section>
    </main>
  );
}
