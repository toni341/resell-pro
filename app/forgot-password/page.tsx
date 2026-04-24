import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ForgotPasswordPageProps = {
  searchParams: Promise<{ email?: string }>;
};

export default async function ForgotPasswordPage({ searchParams }: ForgotPasswordPageProps) {
  const params = await searchParams;
  const emailHint = params.email?.trim();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
      <Card className="w-full">
        <CardHeader className="space-y-2">
          <Badge variant="outline" className="w-fit">
            Recupero password
          </Badge>
          <CardTitle>Ti aiutiamo a rientrare</CardTitle>
          <CardDescription>
            Il reset password e in fase di attivazione. Intanto contattaci e ti sblocchiamo subito.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            {emailHint
              ? `Email rilevata: ${emailHint}`
              : "Non abbiamo rilevato una email. Torna al login e inseriscila prima di cliccare recupera password."}
          </p>
          <p className="text-muted-foreground">
            Supporto rapido:{" "}
            <a className="font-medium text-foreground underline-offset-4 hover:underline" href="mailto:support@resellpro.app">
              support@resellpro.app
            </a>
          </p>
          <Link href="/login?mode=signin" className="font-medium text-foreground underline-offset-4 hover:underline">
            Torna al login
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
