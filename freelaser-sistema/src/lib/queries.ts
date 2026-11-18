import "server-only";
import { cache } from "react";
import { db } from "./db";

export const getUnits = cache(() =>
  db.unit.findMany({ where: { active: true }, orderBy: { order: "asc" }, include: { hours: { orderBy: { weekday: "asc" } } } }),
);

export const getHomeSections = cache(() => db.homeSection.findMany({ orderBy: { order: "asc" } }));

export async function getCartCount(userId: string): Promise<number> {
  const r = await db.cartItem.aggregate({ where: { userId }, _sum: { qty: true } });
  return r._sum.qty ?? 0;
}

export { hoursText } from "./format";
