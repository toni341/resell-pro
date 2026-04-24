import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function TestDbPage() {
  const session = await getServerSession(authOptions);

  let credits: number | null = null;

  if (session?.user?.email) {
    await connectToDatabase();
    const user = await User.findOne({ email: session.user.email.toLowerCase() })
      .select("credits")
      .lean<{ credits?: number }>();

    credits = user?.credits ?? null;
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Test Database</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            Stato login: <strong>{session?.user ? "Autenticato" : "Non autenticato"}</strong>
          </p>
          <p>
            Credits utente: <strong>{credits ?? "N/A"}</strong>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
