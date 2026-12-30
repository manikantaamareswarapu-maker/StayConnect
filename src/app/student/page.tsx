import Link from "next/link";
import EnquiryPanel from "../enquiry-panel";
import LiveHomes from "../live-homes";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Student dashboard | Stay Connect" };

export default function StudentDashboard() {
  return <main className="min-h-screen bg-background">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
      <Link href="/" className="flex items-center gap-3"><span className="brand-mark" aria-hidden="true"/><span className="text-xl font-extrabold text-navy">Stay Connect</span></Link>
      <nav className="flex flex-wrap gap-2 text-sm font-semibold text-navy"><Link className="rounded-xl border border-slate-200 px-4 py-2" href="/#homes">Find a home</Link><Link className="rounded-xl border border-slate-200 px-4 py-2" href="/#account">My account</Link></nav>
    </div></header>
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8"><p className="text-sm font-semibold text-[#466b58]">Student dashboard</p><h1 className="mt-2 text-4xl font-extrabold tracking-tight text-navy">Find your place in France.</h1><p className="mt-3 max-w-2xl text-slate-600">Return to the homes you like, compare rental costs and reach the listing agent directly.</p></div>
    <div className="mx-auto max-w-7xl flex flex-wrap gap-3 px-5 sm:px-8"><a className="rounded-xl bg-navy px-4 py-2 text-sm font-bold text-white" href="#homes">Saved homes</a><a className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-navy" href="#enquiries">My enquiries &amp; reports</a></div>
    <LiveHomes savedOnly />
    <EnquiryPanel mode="student"/>
  </main>;
}
