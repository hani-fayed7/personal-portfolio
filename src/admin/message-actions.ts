"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { contactMessages } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-guard";

export async function setMessageRead(id: string, read: boolean) {
  await requireAdmin();
  await db.update(contactMessages).set({ readAt: read ? new Date() : null }).where(eq(contactMessages.id, id));
  refresh();
}

export async function deleteMessage(id: string) {
  await requireAdmin();
  await db.delete(contactMessages).where(eq(contactMessages.id, id));
  redirect("/admin/messages?notice=deleted");
}
