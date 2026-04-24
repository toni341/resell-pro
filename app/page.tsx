import Link from "next/link";
import Image from "next/image";
import { getServerSession } from "next-auth";
import { ArrowRight, BarChart3, CloudUpload, Sparkles, Zap } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { PricingTable } from "@/components/PricingTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function Home() {
  const session = await getServerSession(authOptions);
  const authCtaHref = session?.user?.id ? "/dashboard" : "/login?mode=signin&callbackUrl=/dashboard";
  const startCtaHref = session?.user?.id ? "/dashboard/new" : "/login?mode=signup&callbackUrl=/dashboard/new";

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-10">
      <header className="mb-10 flex items-center justify-between gap-4">
        <p className="text-sm font-semibold tracking-wide">Vlix</p>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link href={authCtaHref}>Accedi</Link>
          </Button>
          <Button asChild>
            <Link href="/login?mode=signup&callbackUrl=/dashboard">Registrati</Link>
          </Button>
        </div>
      </header>

      <section className="mb-14 rounded-2xl border border-border/70 bg-card p-7 shadow-[0_8px_30px_rgba(16,185,129,0.08)] md:p-10">
        <div className="space-y-6">
          <Badge variant="outline" className="text-sm font-semibold">
            App AI per reseller che vogliono vendere di piu
          </Badge>
          <h1 className="max-w-5xl text-4xl font-black leading-tight tracking-tight text-foreground md:text-6xl">
            FOTO PERFETTE.
            <br />
            ANNUNCI CHE CONVERTONO.
            <br />
            TUTTO IN MENO DI 10 SECONDI.
          </h1>
          <p className="max-w-3xl text-base font-medium text-muted-foreground md:text-lg">
            Carichi una foto, noi la ripuliamo con sfondo grigio e ti consegniamo titolo, descrizione e hashtag
            pronti per Vinted, Depop ed eBay.
          </p>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button asChild>
            <Link href={startCtaHref}>
              Inizia Gratis <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="secondary" className="font-semibold">
            <Link href="#pricing">Scegli il tuo piano</Link>
          </Button>
          <Button asChild variant="outline">
            <a href="#stack">Vedi stack tecnico</a>
          </Button>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 text-sm text-muted-foreground">
          <span className="rounded-full border px-3 py-1">Upload batch 5+ foto</span>
          <span className="rounded-full border px-3 py-1">Copy universale marketplace</span>
        </div>
      </section>

      <section id="stack" className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CloudUpload className="h-4 w-4" />
              Media Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Upload immagini su S3 con base per post-processing professionale.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4" />
              Automazione Listing
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Generazione SEO automatica di titolo, descrizione e hashtag.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4" />
              Growth & Metrics
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Tracking delle performance e crescita vendite con dashboard analytics e monetizzazione integrata.
          </CardContent>
        </Card>
      </section>

      <section className="mt-12 space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Prima / Dopo AI</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Mostra subito ai visitatori il salto di qualita: da foto casual a inserzione pronta vendita.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base">Prima</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-[4/5] overflow-hidden rounded-lg border">
                <Image
                  src="/before-real.png"
                  alt="Foto reale originale prodotto prima della lavorazione"
                  width={1024}
                  height={922}
                  className="block h-full w-full object-cover object-center"
                />
              </div>
            </CardContent>
          </Card>
          <Card className="overflow-hidden border-primary/40 ring-1 ring-primary/20">
            <CardHeader>
              <CardTitle className="text-base">Dopo (Vlix)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-[4/5] overflow-hidden rounded-lg border border-primary/20">
                <Image
                  src="/after-real.png"
                  alt="Foto reale lavorata con sfondo grigio"
                  width={436}
                  height={681}
                  className="block h-full w-full object-cover object-center"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mt-12 space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Dicono di noi</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="space-y-2 pt-4">
              <p className="text-sm text-muted-foreground">
                “Prima perdevo ore per singolo annuncio. Ora faccio batch da 5 foto in pochi minuti.”
              </p>
              <p className="text-sm font-semibold">Marco, reseller streetwear</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 pt-4">
              <p className="text-sm text-muted-foreground">
                “Le foto sembrano studio quality e i testi convertono di piu su Vinted.”
              </p>
              <p className="text-sm font-semibold">Giulia, vintage curator</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 pt-4">
              <p className="text-sm text-muted-foreground">
                “Ho standardizzato tutto il flusso e pubblico ogni giorno senza stress.”
              </p>
              <p className="text-sm font-semibold">Tony, marketplace seller</p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section id="pricing" className="mt-12 space-y-4">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-primary" />
          <h2 className="text-2xl font-semibold tracking-tight">Scegli Gratis o Vlix Pro</h2>
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Parti con il piano gratuito o passa subito a Vlix Pro per pubblicare senza limiti.
        </p>
        <PricingTable />
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 p-3 backdrop-blur md:hidden">
        <div className="mx-auto flex w-full max-w-md gap-2">
          <Button asChild className="h-11 flex-1">
            <Link href={startCtaHref}>Inizia Gratis</Link>
          </Button>
          <Button asChild variant="secondary" className="h-11 flex-1">
            <Link href="#pricing">Scegli Vlix Pro</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
