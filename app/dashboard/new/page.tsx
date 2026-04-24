"use client";

import { useEffect, useMemo, useState } from "react";
import posthog from "posthog-js";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { Copy, ImagePlus, Loader2, UploadCloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function NewListingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const upgraded = searchParams?.get("upgraded") === "1";

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileName, setFileName] = useState("Nessuna immagine selezionata");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [condition, setCondition] = useState("");
  const [category, setCategory] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [copyStyle, setCopyStyle] = useState<"informale_marketplace" | "professionale" | "dettagliato">(
    "professionale"
  );
  const [shadowInjectionEnabled, setShadowInjectionEnabled] = useState(true);
  const [watermarkEnabled, setWatermarkEnabled] = useState(false);
  const [watermarkText, setWatermarkText] = useState("");
  const [watermarkLogoUrl, setWatermarkLogoUrl] = useState("");
  const [selectedImagePreviewUrl, setSelectedImagePreviewUrl] = useState<string | null>(null);
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const [batchResults, setBatchResults] = useState<
    Array<{
      fileName: string;
      processedImageUrl: string;
      title: string;
      description: string;
      hashtags: string[];
      brand: string;
      model?: string;
      condition: string;
      category: string;
      size?: string;
      color?: string;
    }>
  >([]);
  const [remainingCredits, setRemainingCredits] = useState<number | null>(null);
  const [isProPlan, setIsProPlan] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState<string | null>(null);
  const [generationElapsedMs, setGenerationElapsedMs] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [generationFeedback, setGenerationFeedback] = useState<string | null>(null);

  const dropzoneStyles = useMemo(
    () =>
      dragActive
        ? "border-primary bg-primary/5"
        : "border-border hover:border-primary/60 hover:bg-muted/40",
    [dragActive]
  );

  function applyFile(file: File) {
    setSelectedFile(file);
    setSelectedFiles([file]);
    setFileName(file.name);
    setSelectedImagePreviewUrl((previousUrl) => {
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      return URL.createObjectURL(file);
    });
  }

  function applyFiles(files: File[]) {
    if (files.length === 0) return;
    setSelectedFile(files[0]);
    setSelectedFiles(files);
    setFileName(
      files.length === 1 ? files[0].name : `${files.length} foto selezionate (prima: ${files[0].name})`
    );
    setSelectedImagePreviewUrl((previousUrl) => {
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      return URL.createObjectURL(files[0]);
    });
  }

  function onFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files ? Array.from(event.target.files) : [];
    if (files.length === 0) return;
    applyFiles(files);
  }

  function onDrop(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    applyFile(file);
  }

  useEffect(() => {
    return () => {
      if (selectedImagePreviewUrl) URL.revokeObjectURL(selectedImagePreviewUrl);
    };
  }, [selectedImagePreviewUrl]);

  useEffect(() => {
    let cancelled = false;

    async function loadCredits() {
      try {
        const response = await fetch("/api/stripe/subscription-status", { method: "GET" });
        if (!response.ok) return;
        const data = (await response.json()) as { isPro?: boolean; credits?: number };
        if (cancelled) return;
        setIsProPlan(Boolean(data.isPro));
        if (typeof data.credits === "number") {
          setRemainingCredits(data.credits);
        }
      } catch {
        // Silent: page can still work even if status endpoint is temporarily unavailable.
      }
    }

    void loadCredits();
    return () => {
      cancelled = true;
    };
  }, []);

  async function copyToClipboard(value: string) {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopyFeedback("Copiato");
    window.setTimeout(() => setCopyFeedback(null), 1200);
  }

  async function generateListing() {
    if (!selectedFile) {
      setError("Seleziona prima un'immagine.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setGenerationFeedback(null);
    setGenerationElapsedMs(null);
    setGenerationStep("Rimozione sfondo in corso...");
    posthog.capture("listing_generate_clicked");
    const startedAt = performance.now();
    let phaseTimer: number | null = null;

    try {
      phaseTimer = window.setTimeout(() => {
        setGenerationStep("Generazione testi...");
      }, 1600);

      const payload = new FormData();
      const filesToUpload = selectedFiles.length > 0 ? selectedFiles : selectedFile ? [selectedFile] : [];
      if (filesToUpload.length === 0) {
        throw new Error("Nessuna foto selezionata per il batch.");
      }
      for (const file of filesToUpload) {
        payload.append("images", file);
      }
      payload.append("copyStyle", copyStyle);
      payload.append("shadowInjectionEnabled", String(shadowInjectionEnabled));
      payload.append("watermarkEnabled", String(watermarkEnabled));
      payload.append("watermarkText", watermarkText);
      payload.append("watermarkLogoUrl", watermarkLogoUrl);

      const response = await fetch("/api/generate-listing", {
        method: "POST",
        body: payload,
      });

      const data = (await response.json()) as {
        error?: string;
        results?: Array<{
          fileName: string;
          processedImageUrl: string;
          title: string;
          description: string;
          hashtags: string[];
          brand: string;
          model?: string;
          condition: string;
          category: string;
          size?: string;
          color?: string;
        }>;
        sourceImageS3Url?: string;
        remainingCredits?: number;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Generazione non riuscita.");
      }

      const first = data.results?.[0];
      setBatchResults(data.results ?? []);
      setProcessedImageUrl(first?.processedImageUrl ?? null);
      setTitle(first?.title ?? "");
      setDescription(first?.description ?? "");
      setHashtags((first?.hashtags ?? []).join(" "));
      setBrand(first?.brand ?? "");
      setModel(first?.model ?? "");
      setCondition(first?.condition ?? "");
      setCategory(first?.category ?? "");
      setSize(first?.size ?? "");
      setColor(first?.color ?? "");
      setRemainingCredits(data.remainingCredits ?? null);
      setGenerationElapsedMs(Math.round(performance.now() - startedAt));
      setGenerationFeedback("Annuncio creato! 1 credito scalato");
      posthog.capture("listing_generated_success", {
        files_count: filesToUpload.length,
        remaining_credits: data.remainingCredits ?? null,
      });
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Errore inatteso durante la generazione.";
      setError(message);
      posthog.capture("listing_generated_error", { message });
    } finally {
      if (phaseTimer) window.clearTimeout(phaseTimer);
      setIsGenerating(false);
      setGenerationStep(null);
    }
  }

  const hasNoCredits = !isProPlan && remainingCredits !== null && remainingCredits <= 0;

  return (
    <main className="w-full space-y-4">
      <header className="space-y-2">
        <Badge variant="outline">Mobile Flow</Badge>
        <h1 className="text-2xl font-semibold tracking-tight">Foto - Sfondo Grigio - Copia</h1>
        <p className="text-sm text-muted-foreground">
          Flusso SPA senza reload: scatta/carica, genera e copia.
        </p>
        {upgraded ? (
          <p className="text-sm font-medium text-primary">
            Piano PRO attivo: crediti sbloccati e generazioni illimitate disponibili.
          </p>
        ) : null}
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5" />
            Upload prodotto
          </CardTitle>
          <CardDescription>Tocca Scatta Foto per aprire subito fotocamera o galleria.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors ${dropzoneStyles}`}
            onDragEnter={() => setDragActive(true)}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setDragActive(false)}
            onDrop={onDrop}
          >
            <ImagePlus className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">Trascina qui la foto o clicca per selezionare</p>
            <p className="text-xs text-muted-foreground">Tutti i formati immagine supportati</p>
            <Input
              id="batch-upload-input"
              type="file"
              className="hidden"
              accept="image/*"
              capture="environment"
              multiple
              onChange={onFileInputChange}
            />
          </label>
          <label className="block">
            <Input
              type="file"
              className="hidden"
              accept="image/*"
              capture="environment"
              multiple
              onChange={onFileInputChange}
            />
            <div className="flex h-14 items-center justify-center rounded-xl bg-primary text-base font-semibold text-primary-foreground">
              Scatta Foto
            </div>
          </label>
          <p className="text-sm text-muted-foreground">File selezionato: {fileName}</p>
          {selectedImagePreviewUrl ? (
            <div className="overflow-hidden rounded-lg border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedImagePreviewUrl}
                alt="Anteprima immagine selezionata"
                className="h-48 w-full object-cover"
              />
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">
            Dopo il caricamento, clicca su &quot;Genera Foto Professionale&quot;: l&apos;AI rimuove lo sfondo e prepara
            l&apos;immagine finale.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm font-medium">Multi-Style Copy</p>
              <select
                value={copyStyle}
                onChange={(event) =>
                  setCopyStyle(event.target.value as "informale_marketplace" | "professionale" | "dettagliato")
                }
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none"
              >
                <option value="informale_marketplace">Informale marketplace</option>
                <option value="professionale">Professionale</option>
                <option value="dettagliato">Dettagliato</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={shadowInjectionEnabled}
                  onChange={(event) => setShadowInjectionEnabled(event.target.checked)}
                />
                Shadow Injection attivo
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={watermarkEnabled}
                  onChange={(event) => setWatermarkEnabled(event.target.checked)}
                />
                Applica watermark
              </label>
            </div>
          </div>
          {watermarkEnabled ? (
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                value={watermarkText}
                onChange={(event) => setWatermarkText(event.target.value)}
                placeholder="Watermark testuale (es. @tuoshop)"
              />
              <Input
                value={watermarkLogoUrl}
                onChange={(event) => setWatermarkLogoUrl(event.target.value)}
                placeholder="URL logo watermark (opzionale)"
              />
            </div>
          ) : null}
          {remainingCredits !== null ? (
            <p className="text-sm text-muted-foreground">
              Crediti residui dopo l&apos;ultima generazione: {remainingCredits}
            </p>
          ) : null}
          {hasNoCredits ? (
            <p className="text-sm font-medium text-destructive">
              Crediti terminati: acquista un pacchetto o passa a Vlix Pro per continuare a generare.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Output annuncio</CardTitle>
          <CardDescription>
            Immagine con sfondo grigio + contenuti ottimizzati per pubblicare su qualsiasi marketplace.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {processedImageUrl ? (
            <div className="overflow-hidden rounded-lg border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={processedImageUrl} alt="Anteprima elaborazione AI" className="h-64 w-full object-cover" />
            </div>
          ) : null}

          {batchResults.length > 1 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">Batch elaborato: {batchResults.length} foto</p>
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-md border p-2">
                {batchResults.map((item) => (
                  <div key={item.fileName} className="rounded-md border p-2">
                    <p className="text-xs text-muted-foreground">{item.fileName}</p>
                    <p className="text-sm font-medium">{item.title}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-sm font-medium">Dati prodotto suggeriti</p>
            <div className="grid gap-3 md:grid-cols-2">
              <Input value={brand} onChange={(event) => setBrand(event.target.value)} placeholder="Marca" />
              <Input value={model} onChange={(event) => setModel(event.target.value)} placeholder="Modello" />
              <Input
                value={condition}
                onChange={(event) => setCondition(event.target.value)}
                placeholder="Condizione"
              />
              <Input
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                placeholder="Categoria"
              />
              <Input value={size} onChange={(event) => setSize(event.target.value)} placeholder="Taglia" />
              <Input value={color} onChange={(event) => setColor(event.target.value)} placeholder="Colore" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium">Titolo</p>
              <Button
                type="button"
                variant="outline"
                className="h-12 w-full px-4 text-base sm:w-auto"
                onClick={() => copyToClipboard(title)}
              >
                <Copy className="mr-2 h-3.5 w-3.5" />
                Copia Titolo
              </Button>
            </div>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Titolo annuncio"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium">Descrizione</p>
              <Button
                type="button"
                variant="outline"
                className="h-12 w-full px-4 text-base sm:w-auto"
                onClick={() => copyToClipboard(description)}
              >
                <Copy className="mr-2 h-3.5 w-3.5" />
                Copia Descrizione
              </Button>
            </div>
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Descrizione"
              rows={5}
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium">Hashtag</p>
              <Button
                type="button"
                variant="outline"
                className="h-12 w-full px-4 text-base sm:w-auto"
                onClick={() => copyToClipboard(hashtags)}
              >
                <Copy className="mr-2 h-3.5 w-3.5" />
                Copia Hashtag
              </Button>
            </div>
            <Textarea
              value={hashtags}
              onChange={(event) => setHashtags(event.target.value)}
              placeholder="#hashtag1 #hashtag2 #hashtag3"
              rows={3}
            />
          </div>

          <p className="rounded-md border border-primary/20 bg-primary/5 p-3 text-sm text-muted-foreground">
            Quando clicchi su <strong>Genera Foto Professionale</strong>, l&apos;app usa la pipeline AI (immagine +
            copy) e riempie automaticamente titolo, descrizione e hashtag.
          </p>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {generationFeedback ? <p className="text-sm text-primary">{generationFeedback}</p> : null}
          {copyFeedback ? <p className="text-sm text-primary">{copyFeedback}</p> : null}
          {isGenerating && generationStep ? (
            <p className="text-sm text-muted-foreground">{generationStep}</p>
          ) : null}
          {generationElapsedMs !== null ? (
            <p className="text-sm text-muted-foreground">
              Tempo generazione: {(generationElapsedMs / 1000).toFixed(1)}s
            </p>
          ) : null}

          <Button className="h-14 w-full text-base" onClick={generateListing} disabled={isGenerating || hasNoCredits}>
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {generationStep ?? "Generazione in corso..."}
              </>
            ) : (
              "Genera Foto Professionale"
            )}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
