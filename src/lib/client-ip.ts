import { createHash } from "node:crypto";
import { getEnv } from "@/lib/env";

/**
 * The visitor's IP from the request headers, hashed so the raw address is never stored.
 * Only a single-address X-Forwarded-For is trusted (the host's proxy setup is set in phase 6).
 */
export function hashedClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",").map((part) => part.trim()) ?? [];
  const ip = (forwarded.length === 1 ? forwarded[0] : null) ?? headers.get("x-real-ip") ?? "unknown";
  return createHash("sha256").update(`${getEnv().BETTER_AUTH_SECRET}:${ip}`).digest("hex");
}
