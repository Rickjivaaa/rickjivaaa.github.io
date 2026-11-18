import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { AreaForm } from "../area-form";

export default async function EditArea({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [area, products] = await Promise.all([db.bodyArea.findUnique({ where: { id } }), db.product.findMany({ where: { type: "PACKAGE" }, select: { id: true, name: true } })]);
  if (!area) notFound();
  return <AreaForm area={area} products={products} />;
}
