"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type LoginFormProps = {
  callbackUrl: string;
  mode: "signin" | "signup";
};

export function LoginForm({ callbackUrl, mode }: LoginFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtitle = useMemo(
    () =>
      mode === "signup"
        ? "Crea il tuo account Vlix con Google oppure con email e password."
        : "Accedi al tuo account con Google oppure con email e password.",
    [mode]
  );

  async function handleCredentialsSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (mode === "signup") {
        const normalizedName = name.trim();
        const registerResponse = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: normalizedName.length > 0 ? normalizedName : undefined,
            email,
            password,
            marketingConsent,
          }),
        });

        const registerData = (await registerResponse.json().catch(() => ({}))) as { error?: string };
        if (!registerResponse.ok) {
          throw new Error(registerData.error ?? "Registrazione non riuscita.");
        }
      }

      const loginResult = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl,
      });

      if (!loginResult || loginResult.error) {
        throw new Error("Credenziali non valide. Controlla email e password.");
      }

      window.location.href = callbackUrl || "/dashboard/new";
    } catch (err) {
      const message = err instanceof Error ? err.message : "Operazione non riuscita.";
      setError(message);
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full">
      <CardHeader className="space-y-2">
        <CardTitle>{mode === "signup" ? "Registrazione" : "Login"}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleCredentialsSubmit} className="space-y-3">
          {mode === "signup" ? (
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nome (opzionale)"
            />
          ) : null}
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            required
          />
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password (min 8 caratteri)"
              minLength={8}
              required
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted"
              aria-label={showPassword ? "Nascondi password" : "Mostra password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading
              ? "Attendi..."
              : mode === "signup"
                ? "Registrati con email"
                : "Accedi con email"}
          </Button>
          {mode === "signup" ? (
            <label className="flex items-start gap-2 rounded-md border border-border p-3 text-xs text-muted-foreground">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={marketingConsent}
                onChange={(event) => setMarketingConsent(event.target.checked)}
                required
              />
              <span>
                Acconsento al trattamento dei dati per finalita di marketing e accetto{" "}
                <Link href="/terms" className="underline underline-offset-2">
                  Termini di Servizio
                </Link>{" "}
                e{" "}
                <Link href="/privacy-policy" className="underline underline-offset-2">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          ) : null}

          {mode === "signin" ? (
            <div className="text-center">
              <Link
                href={`/forgot-password?email=${encodeURIComponent(email)}`}
                className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
              >
                Recupera password
              </Link>
            </div>
          ) : null}
        </form>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <Button asChild variant="outline" className="w-full">
          <Link
            href={`/api/auth/signin/google?callbackUrl=${encodeURIComponent(callbackUrl)}${
              mode === "signup" ? "&prompt=consent" : "&prompt=select_account"
            }`}
          >
            {mode === "signup" ? "Registrati con Google" : "Accedi con Google"}
          </Link>
        </Button>

        <div className="text-center text-sm text-muted-foreground">
          {mode === "signup" ? "Hai gia un account?" : "Non hai ancora un account?"}{" "}
          <Link
            href={`/login?mode=${mode === "signup" ? "signin" : "signup"}&callbackUrl=${encodeURIComponent(
              callbackUrl
            )}`}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {mode === "signup" ? "Accedi" : "Registrati"}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
