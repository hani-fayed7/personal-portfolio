import { z } from "zod";

// The site's security policy allows no eval: tell Zod not to try compiling its checks
// (it would only probe, but browsers report the attempt as a policy violation).
z.config({ jitless: true });

// Shared by the browser (instant feedback) and the server (the real check).
export const ContactInput = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(120, "Keep the name under 120 characters."),
  email: z
    .string()
    .trim()
    .max(254, "Enter a valid email address, like name@example.com.")
    .pipe(z.email("Enter a valid email address, like name@example.com.")),
  message: z
    .string()
    .trim()
    .min(1, "Write a message.")
    .min(10, "Write at least 10 characters.")
    .max(5000, "Keep the message under 5000 characters."),
  /** Hidden from people; bots tend to fill it in. */
  website: z.string().optional(),
});

export type ContactInput = z.infer<typeof ContactInput>;
export type ContactField = "name" | "email" | "message";
export type ContactErrors = Partial<Record<ContactField, string>>;

/** The first problem with each field, or an empty object when the input is valid. */
export function contactErrors(input: Record<string, unknown>): ContactErrors {
  const result = ContactInput.safeParse(input);
  if (result.success) return {};
  const errors: ContactErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as ContactField;
    errors[field] ??= issue.message;
  }
  return errors;
}

export type ContactState =
  | { status: "idle" }
  | { status: "invalid"; errors: ContactErrors; values: Record<ContactField, string> }
  | { status: "sent" }
  | { status: "limited"; values: Record<ContactField, string> }
  | { status: "failed"; values: Record<ContactField, string> };
