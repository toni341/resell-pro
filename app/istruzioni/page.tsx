export default function IstruzioniPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Conversazione con Gemini - Istruzioni Salvate</h1>
        <p className="text-sm text-muted-foreground">
          Pagina di riferimento rapido per setup API, controlli Health Check e pubblicazione online.
        </p>
      </header>

      <section className="rounded-xl border p-5 space-y-3">
        <h2 className="text-xl font-semibold">1) OpenAI API Key (passi rapidi)</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>Vai su platform.openai.com e accedi con il tuo account.</li>
          <li>Apri API Keys e clicca Create new secret key.</li>
          <li>Copia subito la chiave (sk-... o sk-proj-...).</li>
          <li>Se serve, vai su Billing e carica credito per evitare errori di quota.</li>
        </ol>
      </section>

      <section className="rounded-xl border p-5 space-y-3">
        <h2 className="text-xl font-semibold">2) Cosa dire all&apos;Agente (template pronto)</h2>
        <pre className="whitespace-pre-wrap rounded-lg bg-muted p-4 text-sm">
{`Agente, ho una nuova chiave OpenAI.

La API KEY è: [INCOLLA QUI]

Inseriscila nel file .env.local come OPENAI_API_KEY.
Salva e riavvia il server.
Poi rifai il test finale: upload foto + generazione.`}
        </pre>
      </section>

      <section className="rounded-xl border p-5 space-y-3">
        <h2 className="text-xl font-semibold">3) Variabile Stripe da ricordare</h2>
        <p className="text-sm">
          In locale usa:
          <span className="ml-2 rounded bg-muted px-2 py-1 font-mono text-xs">
            STRIPE_PORTAL_RETURN_URL=http://localhost:3000/dashboard/billing
          </span>
        </p>
        <p className="text-sm text-muted-foreground">
          Quando vai online su Vercel, aggiorna questa URL con il dominio pubblico.
        </p>
      </section>

      <section className="rounded-xl border p-5 space-y-3">
        <h2 className="text-xl font-semibold">4) Health Check</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>Route corretta: /dashboard/health</li>
          <li>Se non sei loggato, verrai reindirizzato a /login</li>
          <li>Dopo login, verifica che i controlli risultino tutti OK</li>
        </ul>
      </section>

      <section className="rounded-xl border p-5 space-y-3">
        <h2 className="text-xl font-semibold">5) Go live su Vercel</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>Push del codice su GitHub (mai committare .env.local).</li>
          <li>Collega repo a Vercel.</li>
          <li>Copia tutte le variabili ambiente su Vercel.</li>
          <li>Deploy e verifica del link pubblico.</li>
        </ul>
      </section>
    </main>
  );
}
