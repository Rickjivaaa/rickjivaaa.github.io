import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { UnitForm } from "../unit-form";

export default async function EditUnidade({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const unit = await db.unit.findUnique({ where: { id }, include: { hours: true } });
  if (!unit) notFound();
  return <UnitForm unit={unit} />;
}
