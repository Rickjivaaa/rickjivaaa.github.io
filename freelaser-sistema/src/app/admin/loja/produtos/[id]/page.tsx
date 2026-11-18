import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProductForm } from "../product-form";

export default async function EditProduto({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, cats, areas, services] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { variants: { orderBy: { name: "asc" } } } }),
    db.category.findMany({ orderBy: { order: "asc" } }),
    db.bodyArea.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true } }),
    db.service.findMany({ where: { usesBodyAreas: false, isFreeEvaluation: false }, orderBy: { order: "asc" }, select: { slug: true, name: true } }),
  ]);
  if (!p) notFound();
  return <ProductForm p={p} cats={cats} areas={areas} services={services} />;
}
