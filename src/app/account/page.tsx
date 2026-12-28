import Link from "next/link";
import AccountPanel from "../account-panel";
import type { Metadata } from "next";
export const metadata:Metadata={title:"Sign in or join | Stay Connect"};
export default function AccountPage(){
  return <main className="min-h-screen bg-background">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4"><Link className="flex items-center gap-3 text-xl font-extrabold text-navy" href="/"><span className="brand-mark" aria-hidden="true"/>Stay Connect</Link><Link href="/#homes" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-navy">Browse homes</Link></div></header>
    <AccountPanel/>
    <div className="mx-auto max-w-7xl px-5 py-8 text-sm text-slate-600"><Link href="/help" className="font-semibold underline">Safety and pilot information</Link></div>
  </main>;
}
