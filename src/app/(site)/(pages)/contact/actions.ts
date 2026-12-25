"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/db/client";
import { contactMessages } from "@/db/schema";
import { ContactInput, contactErrors, type ContactState } from "@/content/contact";
import { hashedClientIp } from "@/lib/client-ip";
import { takeContactSlot } from "@/lib/contact-rate-limit";

export async function sendContactMessage(_previous: ContactState, formData: FormData): Promise<ContactState> {
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
    website: String(formData.get("website") ?? ""),
  };
  const values = { name: raw.name, email: raw.email, message: raw.message };

  const errors = contactErrors(raw);
  if (Object.keys(errors).length) return { status: "invalid", errors, values };

  // A filled hidden field means a bot: pretend it worked and keep nothing.
  if (raw.website.trim()) return { status: "sent" };

  try {
    const ipHash = hashedClientIp(await headers());
    if (!(await takeContactSlot(ipHash))) return { status: "limited", values };
    const input = ContactInput.parse(raw);
    await db.insert(contactMessages).values({
      id: randomUUID(),
      name: input.name,
      email: input.email,
      message: input.message,
      ipHash,
    });
    return { status: "sent" };
  } catch (error) {
    console.error("Contact message could not be saved", error);
    return { status: "failed", values };
  }
}
