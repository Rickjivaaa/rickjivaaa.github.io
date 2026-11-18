import Image from "next/image";

export function AuthShell({ title, sub, children, aside }: { title: string; sub?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden px-4 pt-32 pb-24 sm:px-6">
      <div className="blob -top-40 -left-32 size-[26rem] bg-brand/10" aria-hidden="true" />
      <div className="blob -right-40 bottom-0 size-[24rem] bg-accent/20" aria-hidden="true" style={{ animationDelay: "-6s" }} />
      <div className="relative mx-auto grid max-w-5xl overflow-hidden rounded-[2.5rem] bg-white shadow-2xl md:grid-cols-[1fr_1.2fr]">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-brand p-10 text-white md:flex">
          <div className="blob -right-20 -bottom-24 size-80 bg-accent/40" aria-hidden="true" />
          <Image src="/brand/logo-footer.png" alt="Freelaser Clinic" width={170} height={46} className="relative h-9 w-auto self-start" />
          <div className="relative">{aside ?? <p className="font-heading text-6xl">Escolha ser Free.</p>}</div>
        </div>
        <div className="p-6 sm:p-10">
          <h1 className="text-5xl text-brand">{title}</h1>
          {sub && <p className="mt-2 text-muted">{sub}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </section>
  );
}
