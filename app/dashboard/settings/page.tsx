"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardSettingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const checkoutResult = searchParams?.get("checkout");

  const [isLoadingPortal, setIsLoadingPortal] = useState(false);
  const [isLoadingCheckout, setIsLoadingCheckout] = useState(false);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (checkoutResult === "cancel") {
      setCheckoutNotice("Pagamento annullato. Nessun addebito effettuato.");
      return;
    }

    if (checkoutResult !== "success") {
      return;
    }

    let isCancelled = false;
    let attempts = 0;
    const maxAttempts = 10;

    async function pollSubscription() {
      if (isCancelled) return;
      setError(null);
      setIsCheckingPayment(true);
      setCheckoutNotice("Pagamento ricevuto. Verifico attivazione piano PRO...");

      const response = await fetch("/api/stripe/subscription-status", { method: "GET" });
      const data = (await response.json()) as { isPro?: boolean; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Impossibile verificare lo stato abbonamento.");
      }

      if (data.isPro) {
        setCheckoutNotice("Piano PRO attivo. Reindirizzamento in corso...");
        router.replace("/dashboard/new?upgraded=1");
        return;
      }

      attempts += 1;
      if (attempts >= maxAttempts) {
        setCheckoutNotice(
          "Pagamento completato. Stripe sta finalizzando la conferma: aggiorna la pagina tra pochi secondi."
        );
        setIsCheckingPayment(false);
        return;
      }

      window.setTimeout(() => {
        void pollSubscription();
      }, 2000);
    }

    void pollSubscription().catch((err) => {
      if (isCancelled) return;
      const message = err instanceof Error ? err.message : "Errore inatteso.";
      setError(message);
      setIsCheckingPayment(false);
    });

    return () => {
      isCancelled = true;
    };
  }, [checkoutResult, router]);

  async function startCheckout() {
    setError(null);
    setIsLoadingCheckout(true);
    try {
      const response = await fetch("/api/stripe/checkout", { method: "POST" });
      const isJson = response.headers.get("content-type")?.includes("application/json");
      const data = isJson
        ? ((await response.json()) as { url?: string; error?: string })
        : { error: await response.text() };

      if (!response.ok || !data.url) {
        throw new Error(data.error ?? "Impossibile avviare il checkout.");
      }

      window.location.href = data.url;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Errore inatteso.";
      setError(message);
      setIsLoadingCheckout(false);
    }
  }

  async function openBillingPortal() {
    setError(null);
    setIsLoadingPortal(true);
    try {
      const response = await fetch("/api/stripe/portal", { method: "POST" });
      const data = (await response.json()) as { url?: string; error?: string };

      if (!response.ok || !data.url) {
        throw new Error(data.error ?? "Impossibile aprire il billing portal.");
      }

      window.location.href = data.url;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Errore inatteso.";
      setError(message);
      setIsLoadingPortal(false);
    }
  }

  return (
    <main className="w-full space-y-6">
      <header className="space-y-2">
        <Badge variant="outline">Impostazioni</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">Configurazione account</h1>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Abbonamento Stripe</CardTitle>
          <CardDescription>Gestisci il piano Vlix Pro da 3,99 EUR/mese e i metodi di pagamento.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>Attiva Vlix Pro con Stripe Checkout oppure gestisci l&apos;abbonamento dal Customer Portal.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={startCheckout} disabled={isLoadingCheckout || isLoadingPortal || isCheckingPayment}>
              {isLoadingCheckout ? "Reindirizzamento..." : "Attiva Vlix Pro"}
            </Button>
            <Button
              variant="outline"
              onClick={openBillingPortal}
              disabled={isLoadingPortal || isLoadingCheckout || isCheckingPayment}
            >
              {isLoadingPortal ? "Reindirizzamento..." : "Apri Billing Portal"}
            </Button>
          </div>
          {checkoutNotice ? <p className="text-sm text-primary">{checkoutNotice}</p> : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </CardContent>
      </Card>
    </main>
  );
}
