import { Model, Schema, Types, model, models } from "mongoose";

export interface IListing {
  userId: Types.ObjectId;
  originalFileName: string;
  originalMimeType: string;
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
  subscriptionPlan: "free" | "pro";
  creditsCharged: number;
}

const listingSchema = new Schema<IListing>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    originalFileName: { type: String, required: true, trim: true },
    originalMimeType: { type: String, required: true, trim: true },
    processedImageUrl: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    hashtags: {
      type: [String],
      required: true,
      default: [],
      validate: {
        validator: (value: string[]) => value.length > 0,
        message: "At least one hashtag is required.",
      },
    },
    brand: { type: String, required: true, trim: true, default: "Non specificato", index: true },
    model: { type: String, trim: true, default: "Non specificato", index: true },
    condition: {
      type: String,
      enum: ["nuovo_con_etichetta", "pari_al_nuovo", "ottime_condizioni", "buone_condizioni"],
      required: true,
      default: "ottime_condizioni",
      index: true,
    },
    category: { type: String, required: true, trim: true, default: "abbigliamento", index: true },
    size: { type: String, trim: true },
    color: { type: String, trim: true },
    subscriptionPlan: { type: String, enum: ["free", "pro"], required: true },
    creditsCharged: { type: Number, required: true, min: 0, max: 1 },
  },
  { timestamps: true }
);

listingSchema.index({ userId: 1, createdAt: -1 });

export const Listing: Model<IListing> =
  models.Listing || model<IListing>("Listing", listingSchema);
