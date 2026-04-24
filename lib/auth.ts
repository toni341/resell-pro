import bcrypt from "bcryptjs";
import { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";

export const authOptions: AuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Email e Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.toLowerCase().trim();
        const password = credentials?.password;

        if (!email || !password) return null;

        await connectToDatabase();

        const user = await User.findOne({ email })
          .select("+passwordHash name email image")
          .lean<{
            _id: { toString: () => string };
            email: string;
            name?: string;
            image?: string;
            passwordHash?: string;
          }>();

        if (!user?.passwordHash) return null;

        const validPassword = await bcrypt.compare(password, user.passwordHash);
        if (!validPassword) return null;

        return {
          id: user._id.toString(),
          email: user.email,
          name: user.name ?? "",
          image: user.image ?? "",
        };
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email) return false;
      if (account?.provider !== "google") return true;

      await connectToDatabase();

      const email = user.email.toLowerCase();
      const existingUser = await User.findOne({ email }).lean<{ _id: { toString: () => string } }>();

      if (!existingUser) {
        const createdUser = await User.create({
          email,
          name: user.name ?? "",
          image: user.image ?? "",
          credits: 5,
          subscriptionPlan: "free",
        });

        user.id = createdUser._id.toString();
        return true;
      }

      user.id = existingUser._id.toString();
      return true;
    },
    async jwt({ token, user }) {
      if (user) token.userId = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user) session.user.id = token.userId as string;
      return session;
    },
  },
};
