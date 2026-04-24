"use client";

import { useMemo, useState } from "react";
import { Camera, Sparkles, WandSparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const fallbackHashtags = [
  "#reselling",
  "#fashionmarket",
  "#vintagefinds",
  "#streetwearitalia",
  "#secondhandluxury",
  "#designerpieces",
  "#capsulewardrobe",
  "#outfitinspo",
  "#trendalert",
  "#stylecommunity",
  "#modasostenibile",
  "#prelovedfashion",
  "#fashiondrops",
  "#limiteditem",
  "#shoponline",
  "#resellerlife",
  "#fashionbusiness",
  "#wardrobeupdate",
  "#ootd",
  "#musthave",
];

export function UploadStudio() {
  const [fileName, setFileName] = useState<string>("Nessun file selezionato");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const hashtags = useMemo(() => fallbackHashtags, []);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
    setTitle(`"${cleanName}" - capo premium pronto per il reselling`);
    setDescription(
      `Capo in ottime condizioni con dettagli visivi professionali. Inserzione ottimizzata SEO per massimizzare visibilita e conversione nel marketplace fashion.`
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-2 border-dashed">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Upload rapido capi
          </CardTitle>
          <CardDescription>
            Carica la foto del vestito, poi avvia la pipeline AI per ottimizzazione visual e listing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input type="file" accept="image/*" onChange={handleFileChange} />
          <p className="text-sm text-muted-foreground">File corrente: {fileName}</p>
          <div className="grid gap-3 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <WandSparkles className="h-4 w-4" />
                  Rimozione sfondo (placeholder)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Pipeline prevista: sfondo bianco uniforme + perfezionamento contorni prodotto.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Ombre professionali (placeholder)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Pipeline prevista: ombra morbida realistica per look da catalogo e-commerce.
                </p>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Generatore SEO automatico</CardTitle>
          <CardDescription>
            Titolo, descrizione e hashtag vengono generati automaticamente dall&apos;analisi immagine.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titolo SEO..." />
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrizione ottimizzata..."
            rows={4}
          />
          <div className="flex flex-wrap gap-2">
            {hashtags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
          <Button className="w-full md:w-auto">Salva bozza prodotto</Button>
        </CardContent>
      </Card>
    </div>
  );
}
