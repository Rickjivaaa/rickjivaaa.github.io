import Link from "next/link";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { needs2fa, requireAdmin } from "@/lib/auth";
import SegurancaAdmin from "./seguranca/page";
import { logoutAction } from "@/app/actions/auth";
import { AdminNav } from "./nav";
import { getSettings } from "@/lib/settings";

export const metadata = { title: { default: "Painel", template: "%s · Painel Freelaser" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const { brand } = await getSettings();
  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[260px_1fr]">
      <AdminNav />
      <div className="min-w-0">
        <header className="flex items-center justify-between gap-4 border-b border-line bg-white px-6 py-3 pl-16 lg:pl-6">
          <Link href="/admin" className="flex items-center gap-3">
            <Image src={brand.logo} alt="Freelaser" width={110} height={30} className="h-7 w-auto" />
            <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">Painel</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" target="_blank" className="hidden items-center gap-1 font-semibold text-brand sm:flex">
              Ver site <ExternalLink className="size-3.5" />
            </Link>
            <span className="hidden text-muted md:inline">{admin.name}</span>
            <form action={logoutAction}>
              <button className="font-semibold text-muted hover:text-brand">Sair</button>
            </form>
          </div>
        </header>
        <main id="conteudo" className="mx-auto max-w-6xl p-4 sm:p-8">
          {needs2fa(admin) ? (
            <>
              <p role="alert" className="mb-6 rounded-2xl bg-amber-50 p-4 text-sm font-semibold text-amber-900 ring-1 ring-amber-200">
                Para proteger a loja, ative a verificação em duas etapas antes de usar o painel.
              </p>
              <SegurancaAdmin />
            </>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
