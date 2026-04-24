import { Resend } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendWelcomeSellerEmail(to: string, name: string) {
  if (!process.env.RESEND_FROM) {
    throw new Error("RESEND_FROM is missing.");
  }

  return resend.emails.send({
    from: process.env.RESEND_FROM,
    to,
    subject: "Benvenuto in Resell Pro",
    html: `<p>Ciao ${name}, il tuo account professionale e attivo.</p>`,
  });
}
