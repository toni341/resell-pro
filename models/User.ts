import { Model, Schema, model, models } from "mongoose";

export type SubscriptionPlan = "free" | "pro";

export interface IUser {
  name?: string;
  email: string;
  image?: string;
  passwordHash?: string;
  marketingConsent: boolean;
  marketingConsentAt?: Date;
  credits: number;
  subscriptionPlan: SubscriptionPlan;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true },
    image: { type: String },
    passwordHash: { type: String, select: false },
    marketingConsent: { type: Boolean, default: false },
    marketingConsentAt: { type: Date },
    credits: { type: Number, default: 5 },
    subscriptionPlan: { type: String, enum: ["free", "pro"], default: "free" },
    stripeCustomerId: { type: String, index: true },
    stripeSubscriptionId: { type: String },
  },
  { timestamps: true }
);

export const User: Model<IUser> = models.User || model<IUser>("User", userSchema);
