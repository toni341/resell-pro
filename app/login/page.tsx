import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { LoginForm } from "./login-form";

type LoginPageProps = {
  searchParams: Promise<{ callbackUrl?: string; mode?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getServerSession(authOptions);
  const params = await searchParams;
  const callbackUrl = params.callbackUrl ?? "/dashboard/new";
  const mode = params.mode === "signup" ? "signup" : "signin";

  if (session?.user?.id) {
    redirect(callbackUrl);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
      <LoginForm callbackUrl={callbackUrl} mode={mode} />
    </main>
  );
}
