import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const valid = {
  DATABASE_URL: "mysql://portfolio:secret@127.0.0.1:3307/portfolio",
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
  SITE_URL: "http://localhost:3000",
  UPLOADS_DIR: "./uploads",
  SMTP_HOST: "127.0.0.1",
  SMTP_PORT: "1025",
  SMTP_SECURE: "false",
  MAIL_FROM: "Hani Fayed <info@hanifayed.me>",
};

describe("parseEnv", () => {
  it("accepts a complete local environment", () => {
    const env = parseEnv(valid);
    expect(env.SMTP_PORT).toBe(1025);
    expect(env.SMTP_SECURE).toBe(false);
  });

  it("names a missing DATABASE_URL", () => {
    const rest: Record<string, string> = { ...valid };
    delete rest.DATABASE_URL;
    expect(() => parseEnv(rest)).toThrow(/Invalid environment: DATABASE_URL/);
  });

  it("rejects a short BETTER_AUTH_SECRET", () => {
    expect(() => parseEnv({ ...valid, BETTER_AUTH_SECRET: "short" })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });

  it("lists every invalid variable at once", () => {
    expect(() => parseEnv({ ...valid, SITE_URL: "not a url", SMTP_PORT: "abc" })).toThrow(
      /SITE_URL[\s\S]*SMTP_PORT|SMTP_PORT[\s\S]*SITE_URL/,
    );
  });
});
