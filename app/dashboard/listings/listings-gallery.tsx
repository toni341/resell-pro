"use client";

import { useMemo, useState } from "react";
import { Copy, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type ListingItem = {
  id: string;
  processedImageUrl: string;
  title: string;
  description: string;
  hashtags: string[];
  brand: string;
  model?: string;
  condition: "nuovo_con_etichetta" | "pari_al_nuovo" | "ottime_condizioni" | "buone_condizioni";
  category: string;
  size?: string;
  color?: string;
  createdAt: string;
};

const conditionLabels: Record<ListingItem["condition"], string> = {
  nuovo_con_etichetta: "Nuovo con etichetta",
  pari_al_nuovo: "Pari al nuovo",
  ottime_condizioni: "Ottime condizioni",
  buone_condizioni: "Buone condizioni",
};

function formatDate(value: string) {
  const date = new Date(value);
  return new Intl.DateTimeFormat("it-IT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function ListingsGallery({ items }: { items: ListingItem[] }) {
  const [brandFilter, setBrandFilter] = useState("");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("recent");
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    const values = new Set<string>();
    for (const item of items) {
      if (item.category.trim()) values.add(item.category.trim());
    }
    return Array.from(values).sort((a, b) => a.localeCompare(b, "it"));
  }, [items]);

  const filteredItems = useMemo(() => {
    const brandNeedle = brandFilter.trim().toLowerCase();

    const result = items.filter((item) => {
      const brandMatch = !brandNeedle || item.brand.toLowerCase().includes(brandNeedle);
      const conditionMatch = conditionFilter === "all" || item.condition === conditionFilter;
      const categoryMatch = categoryFilter === "all" || item.category === categoryFilter;
      return brandMatch && conditionMatch && categoryMatch;
    });

    result.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return sortOrder === "recent" ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [items, brandFilter, conditionFilter, categoryFilter, sortOrder]);

  async function copyValue(value: string) {
    if (!value.trim()) return;
    await navigator.clipboard.writeText(value);
    setCopyToast("Copiato!");
    window.setTimeout(() => setCopyToast(null), 1400);
  }

  async function copyFullListing(item: ListingItem) {
    const lines = [
      item.title.trim(),
      "",
      item.description.trim(),
      "",
      item.hashtags.join(" ").trim(),
      "",
      `Marca: ${item.brand}`,
      `Modello: ${item.model || "Non specificato"}`,
      `Condizione: ${conditionLabels[item.condition]}`,
      `Categoria: ${item.category}`,
      item.size ? `Taglia: ${item.size}` : null,
      item.color ? `Colore: ${item.color}` : null,
    ].filter(Boolean);

    await navigator.clipboard.writeText(lines.join("\n"));
    setCopyToast("Copiato!");
    window.setTimeout(() => setCopyToast(null), 1400);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="space-y-2">
          <CardTitle>I tuoi annunci salvati</CardTitle>
          <CardDescription>
            Filtra velocemente per marca, condizione o categoria e recupera subito i dati pronti per la
            pubblicazione.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_220px_220px_220px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={brandFilter}
                onChange={(event) => setBrandFilter(event.target.value)}
                className="pl-9"
                placeholder="Filtra per marca (es. Nike, Adidas, Zara)"
              />
            </div>
            <select
              value={conditionFilter}
              onChange={(event) => setConditionFilter(event.target.value)}
              className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none"
            >
              <option value="all">Tutte le condizioni</option>
              <option value="nuovo_con_etichetta">Nuovo con etichetta</option>
              <option value="pari_al_nuovo">Pari al nuovo</option>
              <option value="ottime_condizioni">Ottime condizioni</option>
              <option value="buone_condizioni">Buone condizioni</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none"
            >
              <option value="all">Tutte le categorie</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none"
            >
              <option value="recent">Piu recenti</option>
              <option value="oldest">Piu vecchi</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {copyToast ? (
        <div className="fixed bottom-5 right-5 z-50 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground shadow-lg">
          {copyToast}
        </div>
      ) : null}

      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Nessun annuncio trovato con i filtri selezionati.
          </CardContent>
        </Card>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              <div className="border-b bg-muted/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.processedImageUrl}
                  alt={`Anteprima annuncio ${item.title}`}
                  className="h-56 w-full object-cover"
                />
              </div>

              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{item.brand}</Badge>
                  {item.model ? <Badge variant="secondary">{item.model}</Badge> : null}
                  <Badge variant="outline">{conditionLabels[item.condition]}</Badge>
                  <Badge variant="outline">{item.category}</Badge>
                </div>

                <div>
                  <p className="line-clamp-2 text-sm font-semibold">{item.title}</p>
                  <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{item.description}</p>
                </div>

                <p className="line-clamp-2 text-xs text-muted-foreground">{item.hashtags.join(" ")}</p>

                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {item.size ? <span>Taglia: {item.size}</span> : null}
                  {item.color ? <span>Colore: {item.color}</span> : null}
                  <span>Creato: {formatDate(item.createdAt)}</span>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => copyFullListing(item)}
                    className="flex-1"
                  >
                    <Copy className="mr-2 h-3.5 w-3.5" />
                    Copia tutto
                  </Button>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => copyValue(item.title)}
                    className="flex-1"
                  >
                    <Copy className="mr-2 h-3.5 w-3.5" />
                    Titolo
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => copyValue(item.description)}
                    className="flex-1"
                  >
                    <Copy className="mr-2 h-3.5 w-3.5" />
                    Descrizione
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      )}
    </div>
  );
}
