const MAILPIT = "http://127.0.0.1:54324";
const WAIT_MS = 10_000;
const POLL_MS = 250;

type Search = { messages: { ID: string }[] };
type Message = { HTML: string; Subject: string };

async function findMessageId(email: string): Promise<string | null> {
  const response = await fetch(
    `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
  );
  const search: Search = await response.json();
  return search.messages[0]?.ID ?? null;
}

// How many e-mails Mailpit holds for the address.
export async function emailCountTo(email: string): Promise<number> {
  const response = await fetch(
    `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
  );
  const search: Search = await response.json();
  return search.messages.length;
}

// Waits for the newest e-mail to the address and returns what `pick` finds in it.
async function readNewest(
  email: string,
  pick: (message: Message) => string | null,
): Promise<string> {
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    const id = await findMessageId(email);
    if (id) {
      const message: Message = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      const found = pick(message);
      if (found) return found;
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  throw new Error(`No e-mail for ${email} in Mailpit (${MAILPIT}) after ${WAIT_MS} ms`);
}

// The first link of the newest e-mail to the address.
export function emailLinkFor(email: string): Promise<string> {
  return readNewest(
    email,
    ({ HTML }) => /href="([^"]+)"/.exec(HTML)?.[1]?.replaceAll("&amp;", "&") ?? null,
  );
}

// The code of the newest e-mail to the address: its only run of digits between two tags.
export function emailCodeFor(email: string): Promise<string> {
  return readNewest(email, ({ HTML }) => />\s*(\d{6,10})\s*</.exec(HTML)?.[1] ?? null);
}

// The subject of the newest e-mail to the address.
export function emailSubjectFor(email: string): Promise<string> {
  return readNewest(email, ({ Subject }) => Subject);
}
