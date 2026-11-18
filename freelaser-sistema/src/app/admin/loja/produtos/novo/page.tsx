import { db } from "@/lib/db";
import { ProductForm } from "../product-form";

export default async function NovoProduto() {
  const [cats, areas, services] = await Promise.all([db.category.findMany({ orderBy: { order: "asc" } }), db.bodyArea.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true } }),
    db.service.findMany({ where: { usesBodyAreas: false, isFreeEvaluation: false }, orderBy: { order: "asc" }, select: { slug: true, name: true } })]);
  return <ProductForm p={null} cats={cats} areas={areas} services={services} />;
}
