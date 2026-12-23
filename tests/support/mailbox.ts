import { expect, type APIRequestContext } from "@playwright/test";

// Reads emails caught by Mailpit (local and CI only; nothing is really sent).
const mailpit = process.env.MAILPIT_URL ?? "http://127.0.0.1:8025";

type Summary = { ID: string; Created: string; Subject: string };

export async function latestEmailTo(
  request: APIRequestContext,
  to: string,
  { subject, after }: { subject: string; after: Date },
): Promise<{ text: string }> {
  let found: Summary | undefined;
  await expect
    .poll(
      async () => {
        const response = await request.get(`${mailpit}/api/v1/search`, {
          params: { query: `to:"${to}" subject:"${subject}"` },
        });
        const { messages } = (await response.json()) as { messages: Summary[] };
        found = messages.find((message) => new Date(message.Created) >= after);
        return Boolean(found);
      },
      { message: `an email to ${to} with subject "${subject}"`, timeout: 10_000 },
    )
    .toBe(true);
  const message = await request.get(`${mailpit}/api/v1/message/${found!.ID}`);
  const { Text } = (await message.json()) as { Text: string };
  return { text: Text };
}
