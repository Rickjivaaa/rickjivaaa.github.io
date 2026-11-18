import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { AccountNav } from "./nav";

export const metadata = { robots: { index: false } };

export default async function ContaLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/conta");
  return (
    <section className="relative overflow-hidden px-4 pt-28 pb-24 sm:px-6">
      <div className="blob -top-40 -right-40 size-[28rem] bg-accent/15" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl">
        <p className="text-sm font-bold tracking-[.2em] text-brand uppercase">Área do cliente</p>
        <h1 className="mt-2 text-5xl sm:text-6xl">Oi, {user.name.split(" ")[0]}!</h1>
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="min-w-0">
            <AccountNav />
            <form action={logoutAction} className="mt-4 hidden lg:block">
              <button className="px-4 text-sm font-semibold text-muted hover:text-brand">Sair da conta</button>
            </form>
          </aside>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </section>
  );
}
