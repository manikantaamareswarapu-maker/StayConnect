import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demonstration privacy and legal information | Stay Connect",
  robots: { index: false, follow: false },
};

export default function LegalPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <Link href="/" className="text-xl font-extrabold text-navy">Stay Connect</Link>
        <h1 className="mt-8 text-4xl font-extrabold text-navy">Demonstration privacy and legal information</h1>
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">Draft information for an independent student project. Publisher and hosting legal details must be confirmed before promoting this version publicly.</p>
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-2xl font-bold text-navy">Purpose and limits</h2>
          <p>Stay Connect is a housing-search prototype. The public demonstration features fictional properties, illustrative images and example filters. It does not offer actual accommodation, arrange viewings, accept new accounts, process bookings or collect rental payments.</p>
          <p>The prototype is independent and is not endorsed by a school, a government body or a real estate agency.</p>
        </section>
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-2xl font-bold text-navy">Privacy information</h2>
          <p>The demonstration does not connect to the account and rental database through the shared client. Sample filters and temporary shortlist choices are handled in your browser. The hosting provider may process technical request and security information to deliver the site. Illustrative images are loaded from Unsplash, which may receive technical request information.</p>
          <p>If you choose to contact support, your email and message may be processed to respond to you. Do not send identity documents, payment details or passwords.</p>
          <p>Depending on applicable law, individuals may have rights relating to their personal data, and may contact the <a href="https://www.cnil.fr/" className="underline">CNIL</a>. The publisher identity, data controller details, retention and hosting arrangements must be confirmed before launch.</p>
        </section>
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-2xl font-bold text-navy">Legal notice</h2>
          <p>Service name: Stay Connect. Independent student demonstration. Publisher identification arrangement pending confirmation.</p>
          <p>Website hosting: Cloudflare Workers, operated by Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. <a className="underline" href="https://www.cloudflare.com/legal/">Cloudflare legal information</a>.</p>
          <p>Domain registration and support mailbox: Infomaniak.</p>
          <p>General support: <a href="mailto:support@stayconnecthousing.fr" className="underline">support@stayconnecthousing.fr</a>.</p>
        </section>
        <section lang="fr" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-2xl font-bold text-navy">Mentions légales et confidentialité — version provisoire</h2>
          <p>Stay Connect est un projet étudiant indépendant et non commercial. Les annonces présentées sont fictives. Aucun logement réel, réservation, création de compte, paiement ou commission n&apos;est proposé dans cette démonstration.</p>
          <p>Hébergement du site : Cloudflare Workers, Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis. Nom de domaine et messagerie de support : Infomaniak.</p>
          <p>Les filtres et la sélection temporaire sont gérés dans le navigateur. L’hébergeur et le fournisseur d’images peuvent traiter des informations techniques. Les courriels adressés au support peuvent être traités pour répondre aux demandes. Ne transmettez aucun document d’identité, mot de passe ni donnée bancaire.</p>
          <p>Pour les questions relatives à la confidentialité : <a className="underline" href="mailto:support@stayconnecthousing.fr">support@stayconnecthousing.fr</a>. Vous pouvez également consulter la <a className="underline" href="https://www.cnil.fr/">CNIL</a>. L’identification de l’éditeur et du responsable du traitement, les durées de conservation et les modalités de traitement restent à confirmer.</p>
        </section>
        <Link className="primary-button mt-8" href="/">Back to home</Link>
      </div>
    </main>
  );
}
