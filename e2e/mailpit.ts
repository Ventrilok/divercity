const MAILPIT = "http://127.0.0.1:54324";
const WAIT_MS = 10_000;
const POLL_MS = 250;

type Search = { messages: { ID: string }[] };
type Message = { HTML: string };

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

// Waits for the newest e-mail to the address and returns the first link it contains.
export async function emailLinkFor(email: string): Promise<string> {
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    const id = await findMessageId(email);
    if (id) {
      const message: Message = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      const link = /href="([^"]+)"/.exec(message.HTML)?.[1];
      if (link) return link.replaceAll("&amp;", "&");
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  throw new Error(`No e-mail for ${email} in Mailpit (${MAILPIT}) after ${WAIT_MS} ms`);
}
