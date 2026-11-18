import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "./db";

export async function audit(userId: string | null, action: string, entity: string, entityId?: string | null, data?: unknown) {
  await db.auditLog.create({
    data: { userId, action, entity, entityId: entityId ?? null, data: data === undefined ? Prisma.JsonNull : (data as Prisma.InputJsonValue) },
  });
}
