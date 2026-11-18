import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { saveCategory } from "../actions/shop";
import { deleteItem } from "../actions/content";
import { AdminForm, PageTitle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

const TYPE: Record<string, string> = { PHYSICAL: "Produto", PACKAGE: "Pacote", GIFT_CARD: "Vale-presente" };

export default async function LojaAdmin() {
  const [products, cats] = await Promise.all([
    db.product.findMany({ orderBy: { createdAt: "desc" }, include: { variants: true, category: true } }),
    db.category.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { products: true } } } }),
  ]);
  return (
    <>
      <PageTitle title="Loja" help="Produtos, pacotes de sessões e vales-presente. Para pedidos e cupons use os atalhos.">
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/loja/pedidos" className="btn btn-ghost text-brand">Pedidos</Link>
          <Link href="/admin/loja/cupons" className="btn btn-ghost text-brand">Cupons</Link>
          <Link href="/admin/loja/produtos/novo" className="btn btn-accent">+ Novo produto</Link>
        </div>
      </PageTitle>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg text-left text-xs text-muted uppercase">
            <tr><th className="p-3">Produto</th><th>Tipo</th><th>Preço</th><th>Estoque</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const stock = p.variants.length ? p.variants.reduce((s, v) => s + v.stock, 0) : p.stock;
              return (
                <tr key={p.id} className="border-t border-line">
                  <td className="p-3">
                    <Link href={`/admin/loja/produtos/${p.id}`} className="flex items-center gap-3 font-semibold hover:text-brand">
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-brand-soft">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="40px" className="object-cover" />}</span>
                      {p.name}
                    </Link>
                  </td>
                  <td>{TYPE[p.type]}</td>
                  <td>{p.salePriceCents ? <><s className="text-muted">{brl(p.priceCents)}</s> {brl(p.salePriceCents)}</> : brl(p.priceCents)}</td>
                  <td className={stock <= 3 ? "font-bold text-red-700" : ""}>{stock}{p.variants.length ? ` (${p.variants.length} opções)` : ""}</td>
                  <td>{p.active ? "Ativo" : "Oculto"}</td>
                  <td className="pr-3 text-right"><Link href={`/admin/loja/produtos/${p.id}`} className="font-bold text-brand">Editar</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="mt-12 mb-3 text-3xl">Categorias</h2>
      <ul className="grid gap-2 sm:grid-cols-3">
        {cats.map((c) => (
          <li key={c.id} className="card p-4">
            <AdminForm action={saveCategory.bind(null, c.id)} submit="Renomear">
              <input name="name" defaultValue={c.name} className="input" aria-label="Nome da categoria" />
              <div className="flex justify-between text-xs text-muted">
                {c._count.products} produto(s)
                {c._count.products === 0 && <ConfirmButton onConfirm={deleteItem.bind(null, "category", c.id)} confirmText="Excluir categoria?">Excluir</ConfirmButton>}
              </div>
            </AdminForm>
          </li>
        ))}
        <li className="card p-4">
          <AdminForm action={saveCategory.bind(null, null)} submit="Criar">
            <input name="name" placeholder="Nova categoria" className="input" aria-label="Nova categoria" />
          </AdminForm>
        </li>
      </ul>
    </>
  );
}
