import { Model, Schema, Types, model, models } from "mongoose";

export interface IProduct {
  userId: Types.ObjectId;
  imageUrl: string;
  title: string;
  description: string;
  hashtags: string[];
  brand?: string;
  model?: string;
  category?: string;
  color?: string;
}

const productSchema = new Schema<IProduct>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    imageUrl: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    hashtags: { type: [String], default: [] },
    brand: { type: String, trim: true },
    model: { type: String, trim: true },
    category: { type: String, trim: true },
    color: { type: String, trim: true },
  },
  { timestamps: true }
);

productSchema.index({ userId: 1, createdAt: -1 });

export const Product: Model<IProduct> = models.Product || model<IProduct>("Product", productSchema);
