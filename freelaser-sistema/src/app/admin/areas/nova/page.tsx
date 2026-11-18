import { db } from "@/lib/db";
import { AreaForm } from "../area-form";

export default async function NovaArea() {
  const products = await db.product.findMany({ where: { type: "PACKAGE" }, select: { id: true, name: true } });
  return <AreaForm area={null} products={products} />;
}
