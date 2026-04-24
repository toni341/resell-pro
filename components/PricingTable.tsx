"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function PricingTable() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpgrade() {
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/stripe/checkout", { method: "POST" });
      const isJson = response.headers.get("content-type")?.includes("application/json");
      const data = isJson
        ? ((await response.json()) as { url?: string; error?: string })
        : { error: await response.text() };

      if (!response.ok || !data.url) {
        if (response.status === 401) {
          window.location.href = "/login?mode=signin&callbackUrl=/pricing";
          return;
        }
        throw new Error(data.error ?? "Unable to start checkout.");
      }

      window.location.href = data.url;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected checkout error.";
      setError(message);
      setIsLoading(false);
    }
  }

  return (
    <section className="grid gap-4 md:grid-cols-2">
      <Card className="border-0 ring-1 ring-foreground/5">
        <CardHeader>
          <CardTitle>Free</CardTitle>
          <CardDescription>Perfetto per iniziare subito</CardDescription>
          <p className="text-3xl font-semibold">EUR 0</p>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-600" /> 5 crediti totali inclusi
          </p>
          <p className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-600" /> Accesso dashboard
          </p>
          <Button asChild variant="outline" className="h-11 w-full text-base font-semibold">
            <a href="/login?mode=signup&callbackUrl=/dashboard/new">Scegli Gratis</a>
          </Button>
        </CardContent>
      </Card>

      <Card className="border-primary ring-2 ring-primary/20">
        <CardHeader>
          <CardTitle>Vlix Pro</CardTitle>
          <CardDescription>Piano Vlix Pro per reseller professionale</CardDescription>
          <p className="text-3xl font-semibold">EUR 3,99/mese</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-600" /> Generazioni illimitate
            </p>
            <p className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-600" /> Priorita nelle nuove funzionalita
            </p>
            <p className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-600" /> Supporto premium
            </p>
            <p className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-600" /> Perfetto per chi vuole vendere con continuita
            </p>
          </div>
          <Button onClick={handleUpgrade} disabled={isLoading} className="h-11 w-full text-base font-semibold">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Reindirizzamento...
              </>
            ) : (
              "Scegli Vlix Pro"
            )}
          </Button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </CardContent>
      </Card>
    </section>
  );
}
