import { Model, Schema, Types, model, models } from "mongoose";

export interface IProduct {
  ownerId: Types.ObjectId;
  title: string;
  description: string;
  hashtags: string[];
  imageUrl: string;
  imageKey: string;
  price: number;
  status: "draft" | "published" | "sold";
}

const productSchema = new Schema<IProduct>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    hashtags: [{ type: String }],
    imageUrl: { type: String, required: true },
    imageKey: { type: String, required: true },
    price: { type: Number, required: true },
    status: {
      type: String,
      enum: ["draft", "published", "sold"],
      default: "draft",
      index: true,
    },
  },
  { timestamps: true }
);

export const Product: Model<IProduct> =
  models.Product || model<IProduct>("Product", productSchema);
