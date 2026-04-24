import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Activity, CreditCard, LayoutDashboard, PlusSquare, Rows3, Settings } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type DashboardLayoutProps = {
  children: React.ReactNode;
};

export default async function DashboardLayout({ children }: DashboardLayoutProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.email) {
    redirect("/login?mode=signin&callbackUrl=/dashboard/new");
  }

  let credits = 0;
  await connectToDatabase();
  const user = await User.findOne({ email: session.user.email.toLowerCase() })
    .select("credits")
    .lean<{ credits?: number }>();
  credits = user?.credits ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-3 py-4 sm:max-w-lg">
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Vlix App</p>
            <Badge variant="secondary" className="flex items-center gap-2">
              <CreditCard className="h-3.5 w-3.5" />
              Crediti: {credits}
            </Badge>
          </div>
          <nav className="flex gap-2 overflow-x-auto pb-1 text-xs">
            <Link href="/dashboard/new" className="flex items-center gap-1 rounded-md border px-3 py-2">
              <PlusSquare className="h-3.5 w-3.5" />
              Scatta
            </Link>
            <Link href="/dashboard/listings" className="flex items-center gap-1 rounded-md border px-3 py-2">
              <Rows3 className="h-3.5 w-3.5" />
              Storico
            </Link>
            <Link href="/dashboard/settings" className="flex items-center gap-1 rounded-md border px-3 py-2">
              <Settings className="h-3.5 w-3.5" />
              Billing
            </Link>
            <Link href="/dashboard/health" className="flex items-center gap-1 rounded-md border px-3 py-2">
              <Activity className="h-3.5 w-3.5" />
              Health
            </Link>
            <Link href="/dashboard" className="flex items-center gap-1 rounded-md border px-3 py-2">
              <LayoutDashboard className="h-3.5 w-3.5" />
              Home
            </Link>
          </nav>
        </CardContent>
      </Card>

      <section className="pb-8">{children}</section>
    </div>
  );
}
