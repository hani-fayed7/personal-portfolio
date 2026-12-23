import { describe, expect, it } from "vitest";
import { ContactInput, contactErrors } from "@/content/contact";

const valid = { name: "Rana", email: "rana@example.com", message: "I'd like to talk about a QA role.", website: "" };

describe("ContactInput", () => {
  it("accepts a complete message", () => {
    expect(ContactInput.safeParse(valid).success).toBe(true);
  });

  it("explains each missing field", () => {
    const errors = contactErrors({ name: "", email: "", message: "", website: "" });
    expect(errors).toEqual({
      name: "Enter your name.",
      email: "Enter a valid email address, like name@example.com.",
      message: "Write a message.",
    });
  });

  it("asks for a longer message", () => {
    expect(contactErrors({ ...valid, message: "Hi" })).toEqual({ message: "Write at least 10 characters." });
  });

  it("trims spaces before checking", () => {
    expect(contactErrors({ ...valid, name: "   " })).toEqual({ name: "Enter your name." });
  });

  it("rejects a message longer than 5000 characters", () => {
    expect(contactErrors({ ...valid, message: "a".repeat(5001) })).toEqual({
      message: "Keep the message under 5000 characters.",
    });
  });
});
