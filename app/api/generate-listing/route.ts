import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { uploadImageToS3 } from "@/lib/aws-s3";
import { Listing } from "@/models/Listing";
import { Product } from "@/models/Product";
import { User } from "@/models/User";

type ListingGeneration = {
  title: string;
  description: string;
  hashtags: string[];
  brand: string;
  model?: string;
  condition: "nuovo_con_etichetta" | "pari_al_nuovo" | "ottime_condizioni" | "buone_condizioni";
  category: string;
  size?: string;
  color?: string;
};

type CopyStyle = "informale_marketplace" | "informale_vinted" | "professionale" | "dettagliato";

function normalizeImageMimeType(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mime = file.type?.toLowerCase() ?? "";

  if (ext === "jfif" || ext === "jpe" || mime === "image/pjpeg") return "image/jpeg";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "heic") return "image/heic";
  if (ext === "heif") return "image/heif";
  if (mime.startsWith("image/")) return mime;

  return "image/jpeg";
}

function normalizeCopyStyle(value?: string): "informale_marketplace" | "professionale" | "dettagliato" {
  if (value === "dettagliato") return "dettagliato";
  if (value === "professionale") return "professionale";
  if (value === "informale_marketplace" || value === "informale_vinted") return "informale_marketplace";
  return "professionale";
}

async function uploadImageToCloudinary(file: File) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error("Cloudinary non configurato: mancano CLOUDINARY_CLOUD_NAME o CLOUDINARY_UPLOAD_PRESET.");
  }

  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", uploadPreset);
  body.append("folder", "resellpro/products");

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body,
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Cloudinary upload failed: ${details || response.statusText}`);
  }

  const data = (await response.json()) as { secure_url?: string };
  if (!data.secure_url) {
    throw new Error("Cloudinary upload failed: secure_url mancante.");
  }

  return data.secure_url;
}

function buildCompositedImageDataUrl({
  objectDataUrl,
  bgColor,
  injectShadow,
  watermarkText,
  watermarkLogoUrl,
}: {
  objectDataUrl: string;
  bgColor: string;
  injectShadow: boolean;
  watermarkText?: string;
  watermarkLogoUrl?: string;
}) {
  const safeBgColor = bgColor.startsWith("#") ? bgColor : `#${bgColor}`;
  const escapedWatermarkText = (watermarkText ?? "").replace(/[<>&"]/g, "");

  const imageLayer = injectShadow
    ? `<image href="${objectDataUrl}" x="120" y="80" width="784" height="784" preserveAspectRatio="xMidYMid meet" filter="url(#shadow)" />`
    : `<image href="${objectDataUrl}" x="120" y="80" width="784" height="784" preserveAspectRatio="xMidYMid meet" />`;

  const watermarkLayer = watermarkLogoUrl
    ? `<image href="${watermarkLogoUrl}" x="760" y="860" width="180" height="120" preserveAspectRatio="xMaxYMax meet" opacity="0.85" />`
    : escapedWatermarkText
      ? `<text x="940" y="960" text-anchor="end" font-size="36" font-family="Inter, Arial, sans-serif" fill="#ffffff" opacity="0.9">${escapedWatermarkText}</text>`
      : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="22" stdDeviation="20" flood-color="#000000" flood-opacity="0.35" />
    </filter>
  </defs>
  <rect x="0" y="0" width="1024" height="1024" fill="${safeBgColor}" />
  ${imageLayer}
  ${watermarkLayer}
</svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

async function processImageWithPhotoroom(file: File, injectShadow: boolean) {
  const apiKey = process.env.PHOTOROOM_API_KEY;
  if (!apiKey) {
    throw new Error("PHOTOROOM_API_KEY non configurata.");
  }

  const form = new FormData();
  form.append("image_file", file);
  form.append("padding", "0.08");
  if (injectShadow) {
    form.append("shadow_mode", "soft");
  }

  const response = await fetch("https://sdk.photoroom.com/v1/segment", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
    },
    body: form,
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Photoroom error: ${details || response.statusText}`);
  }

  const contentType = response.headers.get("content-type") ?? "image/png";
  const bytes = Buffer.from(await response.arrayBuffer()).toString("base64");
  return `data:${contentType};base64,${bytes}`;
}

async function generateListingTextWithOpenAI(
  productHint: string,
  imageUrl: string,
  copyStyle: CopyStyle
): Promise<ListingGeneration> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY non configurata.");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o",
      temperature: 0.7,
      messages: [
        {
          role: "system",
          content:
            "Sei un assistente per annunci di prodotti usati su marketplace multipli (es. eBay, Wallapop, Subito, Depop). Devi massimizzare chiarezza, accuratezza e conversione. Rispondi SOLO con JSON valido.",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text:
                `Analizza l'immagine del prodotto "${productHint}" e genera un annuncio efficace in italiano ottimizzato per marketplace di usato multipiattaforma (eBay, Wallapop, Subito, Depop e simili).` +
                ` Usa uno stile di scrittura: ${copyStyle}.` +
                " Mantieni toni realistici (non inventare dettagli non visibili), privilegia specifiche verificabili e orientati alla vendita." +
                " Rispondi con JSON con queste chiavi esatte:" +
                ' title (max 90 caratteri, SEO), description (max 600 caratteri, adatta a qualsiasi marketplace), hashtags (array esatto di 20 hashtag, tutti in lowercase e con #, utili in piu piattaforme),' +
                ' brand (string, usa \"Non specificato\" se non certo),' +
                ' model (string, usa \"Non specificato\" se non riconoscibile),' +
                ' condition (uno tra: nuovo_con_etichetta, pari_al_nuovo, ottime_condizioni, buone_condizioni),' +
                ' category (string breve, es. sneakers, felpa, giacca),' +
                ' size (string opzionale),' +
                ' color (string opzionale).' +
                " Nella description includi anche una breve sezione con: punti di forza, stato del prodotto, e note utili per spedizione/ritiro quando pertinenti.",
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
              },
            },
          ],
        },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`OpenAI error: ${details || response.statusText}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI response vuota.");
  }

  const parsed = JSON.parse(content) as Partial<ListingGeneration>;
  if (
    !parsed.title ||
    !parsed.description ||
    !Array.isArray(parsed.hashtags) ||
    !parsed.brand ||
    !parsed.condition ||
    !parsed.category
  ) {
    throw new Error("OpenAI response non valida.");
  }

  const allowedConditions = new Set([
    "nuovo_con_etichetta",
    "pari_al_nuovo",
    "ottime_condizioni",
    "buone_condizioni",
  ] as const);
  const normalizedCondition = allowedConditions.has(parsed.condition)
    ? parsed.condition
    : "ottime_condizioni";

  return {
    title: parsed.title.trim(),
    description: parsed.description.trim(),
    hashtags: parsed.hashtags
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 20),
    brand: parsed.brand.trim() || "Non specificato",
    model: parsed.model?.trim() || "Non specificato",
    condition: normalizedCondition,
    category: parsed.category.trim() || "abbigliamento",
    size: parsed.size?.trim() || undefined,
    color: parsed.color?.trim() || undefined,
  };
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const imageEntries = formData.getAll("images");
  const fallbackSingle = formData.get("image");
  const files = imageEntries.filter((entry): entry is File => entry instanceof File);
  if (files.length === 0 && fallbackSingle instanceof File) {
    files.push(fallbackSingle);
  }
  const copyStyle = normalizeCopyStyle(formData.get("copyStyle")?.toString());
  const watermarkEnabled = formData.get("watermarkEnabled")?.toString() === "true";
  const watermarkText = formData.get("watermarkText")?.toString().trim() ?? "";
  const watermarkLogoUrl = formData.get("watermarkLogoUrl")?.toString().trim() ?? "";
  const shadowInjectionEnabled = formData.get("shadowInjectionEnabled")?.toString() !== "false";

  if (files.length === 0) {
    return NextResponse.json({ error: "Image is required." }, { status: 400 });
  }

  await connectToDatabase();

  const userId = session.user.id;
  const user = await User.findById(userId)
    .select("subscriptionPlan credits")
    .lean<{ subscriptionPlan?: "free" | "pro"; credits?: number }>();

  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const isPro = user.subscriptionPlan === "pro";
  const currentCredits = user?.credits ?? 0;

  if (!isPro && currentCredits <= 0) {
    return NextResponse.json(
      { error: "Crediti terminati. Passa a Vlix Pro per generazioni illimitate." },
      { status: 402 }
    );
  }

  let remainingCredits = currentCredits;
  const results: Array<{
    sourceImageS3Url: string;
    processedImageUrl: string;
    title: string;
    description: string;
    hashtags: string[];
    brand: string;
    model?: string;
    condition: ListingGeneration["condition"];
    category: string;
    size?: string;
    color?: string;
    fileName: string;
  }> = [];

  for (const file of files) {
    const normalizedMimeType = normalizeImageMimeType(file);
    const normalizedFile =
      file.type === normalizedMimeType ? file : new File([file], file.name, { type: normalizedMimeType });
    const fileBuffer = Buffer.from(await normalizedFile.arrayBuffer());
    let sourceImageS3Url = "";
    let processedImageUrl = "";

    try {
      const cloudinaryReady =
        Boolean(process.env.CLOUDINARY_CLOUD_NAME) && Boolean(process.env.CLOUDINARY_UPLOAD_PRESET);

      if (cloudinaryReady) {
        sourceImageS3Url = await uploadImageToCloudinary(normalizedFile);
      } else {
        const key = `products/${userId}/${Date.now()}-${file.name.replace(/\s+/g, "-")}`;
        sourceImageS3Url = await uploadImageToS3(key, fileBuffer, normalizedMimeType);
      }

      const objectDataUrl = await processImageWithPhotoroom(normalizedFile, shadowInjectionEnabled);
      const bgColor = process.env.PHOTOROOM_BG_COLOR_HEX ?? "d9d9d9";
      processedImageUrl = buildCompositedImageDataUrl({
        objectDataUrl,
        bgColor,
        injectShadow: shadowInjectionEnabled,
        watermarkText: watermarkEnabled ? watermarkText : undefined,
        watermarkLogoUrl: watermarkEnabled ? watermarkLogoUrl : undefined,
      });

      const fileNameHint = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
      const listing = await generateListingTextWithOpenAI(
        fileNameHint || "capo fashion",
        sourceImageS3Url,
        copyStyle
      );

      await Listing.create({
        userId,
        originalFileName: file.name,
        originalMimeType: normalizedMimeType,
        processedImageUrl,
        title: listing.title,
        description: listing.description,
        hashtags: listing.hashtags,
        brand: listing.brand,
        model: listing.model,
        condition: listing.condition,
        category: listing.category,
        size: listing.size,
        color: listing.color,
        subscriptionPlan: isPro ? "pro" : "free",
        creditsCharged: 0,
      });

      await Product.create({
        userId,
        imageUrl: sourceImageS3Url,
        title: listing.title,
        description: listing.description,
        hashtags: listing.hashtags,
        brand: listing.brand,
        model: listing.model,
        category: listing.category,
        color: listing.color,
      });

      results.push({
        sourceImageS3Url,
        processedImageUrl,
        title: listing.title,
        description: listing.description,
        hashtags: listing.hashtags,
        brand: listing.brand,
        model: listing.model,
        condition: listing.condition,
        category: listing.category,
        size: listing.size,
        color: listing.color,
        fileName: file.name,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Errore batch generazione.";
      return NextResponse.json({ error: `${message} (file: ${file.name})` }, { status: 500 });
    }
  }

  if (results.length === 0) {
    return NextResponse.json({ error: "Nessuna foto elaborata nel batch." }, { status: 500 });
  }

  // Credit logic: charge exactly 1 credit per successful "Genera" click (free plan only).
  if (!isPro) {
    const updated = await User.findOneAndUpdate(
      { _id: userId, credits: { $gt: 0 } },
      { $inc: { credits: -1 } },
      { new: true }
    )
      .select("credits")
      .lean<{ credits?: number }>();

    if (!updated) {
      return NextResponse.json(
        { error: "Crediti terminati durante la generazione. Riprova dopo aver attivato Vlix Pro." },
        { status: 402 }
      );
    }

    remainingCredits = updated.credits ?? 0;

  }

  return NextResponse.json({
    results,
    remainingCredits,
    subscriptionPlan: isPro ? "pro" : "free",
  });
}
