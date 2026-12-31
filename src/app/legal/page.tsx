import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pilot terms and privacy | Stay Connect",
  robots: { index: false, follow: false },
};

const privacySections = [
  ["Account and security", "Email, account type and authentication records are used to create and protect your account. Your display name is optional after registration. Authentication uses necessary browser storage to maintain your session."],
  ["Housing activity", "Saved homes, notification preferences, optional enquiry records and reports are used to provide the corresponding dashboard features. Agents supply business contact and authorization information, property details and photographs. Approved listings include public rental information and agent contact details; private addresses are restricted to the listing owner and administrators."],
  ["Notifications", "Account confirmation and password recovery emails support account security. Optional activity emails and new home alerts can be managed on the Notifications page. Disabling optional emails does not disable essential account messages."],
  ["Service providers and external links", "The pilot uses Cloudflare for website delivery, Supabase for authentication, database and storage, and Resend for transactional email. The support mailbox uses Infomaniak. Illustrative images may be loaded from Unsplash. Phone and WhatsApp links take you outside Stay Connect; conversations and rental agreements are handled directly with the agent."],
  ["Privacy requests", "Depending on applicable law, individuals may have rights to access, correct, erase, restrict or object to processing of their data and to data portability. You may also contact the French data protection authority (CNIL). Do not send passwords, identity documents or banking information in support messages."],
  ["Details pending before public onboarding", "The data controller identity and address, privacy contact confirmation, lawful bases, retention and deletion periods, and international transfer safeguards must be finalized before public onboarding. This pilot information is not a complete GDPR privacy notice."],
];

const termsSections = [
  ["Free pilot", "Stay Connect helps students discover accommodation and contact housing professionals. It does not collect rental deposits, platform commissions, rent or booking payments during the pilot. An enquiry is not a reservation or guarantee of availability."],
  ["Listing requirements", "Only appropriately authorized professionals may submit genuine properties. Agents must provide accurate costs, availability, lawful occupancy conditions and photos they have permission to publish. Administrators may review or withdraw inappropriate, inaccurate or unsafe listings. Review is not a guarantee of legality or authenticity."],
  ["Rental arrangements and safety", "Confirm the property, professional authorization, viewing arrangements, complete costs and written rental agreement independently before exchanging documents or money. The rental agreement and any lawful rental payments are handled directly with the professional. Report suspicious listings through Stay Connect."],
  ["Pilot participation", "Do not publish fictional listings as genuine rentals, personal documents, or other people’s private information. The pilot is intended for controlled testing with genuine, authorized participants. Full public terms are pending operator identification and legal review."],
];

export default function LegalPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <Link href="/" className="text-xl font-extrabold text-navy">Stay Connect</Link>
        <h1 className="mt-8 text-4xl font-extrabold text-navy">Pilot terms and privacy information</h1>
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">Draft information for a controlled pilot. Full legal notices, privacy policy and public terms are not yet finalized.</p>
        <nav aria-label="Page sections" className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-navy underline">
          <a href="#privacy">Privacy</a><a href="#terms">Pilot terms</a><a href="#legal-notice">Legal notice</a>
        </nav>
        <section id="privacy" className="mt-8 space-y-4">
          <h2 className="text-2xl font-bold text-navy">Privacy information</h2>
          {privacySections.map(([title, copy]) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="text-lg font-bold text-navy">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-700">{copy}</p></article>)}
          <div className="flex flex-wrap gap-4 text-sm font-semibold text-navy underline"><Link href="/notifications">Notification settings</Link><a href="https://www.cnil.fr/">CNIL</a></div>
        </section>
        <section id="terms" className="mt-8 space-y-4">
          <h2 className="text-2xl font-bold text-navy">Pilot terms</h2>
          {termsSections.map(([title, copy]) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="text-lg font-bold text-navy">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-700">{copy}</p></article>)}
        </section>
        <section id="legal-notice" className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-2xl font-bold text-navy">Legal notice</h2>
          <p className="mt-3 text-sm leading-7 text-slate-700">Service name: Stay Connect. The legal publisher, registered details where applicable, publication director and required hosting contact information remain to be confirmed before a public launch.</p>
          <p className="mt-3 text-sm leading-7 text-slate-700">General support: <a className="font-semibold underline" href="mailto:support@stayconnecthousing.fr">support@stayconnecthousing.fr</a>.</p>
        </section>
        <div className="mt-8 flex flex-wrap gap-4"><Link className="primary-button" href="/">Back to home</Link><Link className="font-semibold text-navy underline self-center" href="/help">Safety information</Link></div>
      </div>
    </main>
  );
}
