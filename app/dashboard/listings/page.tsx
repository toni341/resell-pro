import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { connectToDatabase } from "@/lib/db";
import { authOptions } from "@/lib/auth";
import { ListingsGallery } from "./listings-gallery";
import { Listing } from "@/models/Listing";

type ListingRecord = {
  _id: { toString(): string } | string;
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
  createdAt: Date | string;
};

export default async function DashboardListingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/");
  }

  await connectToDatabase();

  const listings = await Listing.find({ userId: session.user.id })
    .sort({ createdAt: -1 })
    .select("processedImageUrl title description hashtags brand model condition category size color createdAt")
    .lean<ListingRecord[]>();

  const items = listings.map((item) => ({
    id: item._id.toString(),
    processedImageUrl: item.processedImageUrl,
    title: item.title,
    description: item.description,
    hashtags: item.hashtags ?? [],
    brand: item.brand,
    model: item.model,
    condition: item.condition,
    category: item.category,
    size: item.size,
    color: item.color,
    createdAt: new Date(item.createdAt).toISOString(),
  }));

  return (
    <main className="w-full space-y-6">
      <header className="space-y-2">
        <Badge variant="outline">Archivio Annunci</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">Galleria annunci marketplace</h1>
        <p className="text-sm text-muted-foreground">
          Qui trovi tutti gli annunci generati con foto su sfondo grigio e copy ottimizzato.
        </p>
      </header>

      <ListingsGallery items={items} />
    </main>
  );
}
