import { Badge } from "@/components/ui/badge";
import { PricingTable } from "@/components/PricingTable";

export default function PricingPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-6 py-12">
      <header className="space-y-3 text-center">
        <Badge variant="outline">Pricing</Badge>
        <h1 className="text-4xl font-semibold tracking-tight">Scegli il piano giusto per te</h1>
        <p className="text-sm text-muted-foreground">
          Inizia gratis con 5 crediti oppure passa a Vlix Pro per usare la piattaforma senza limiti.
        </p>
      </header>

      <PricingTable />
    </main>
  );
}
