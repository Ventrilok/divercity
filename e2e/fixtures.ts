import { test as base } from "@playwright/test";
import { createPinAs, removePinAs, type TestPin } from "./pins-api";

type TestPins = {
  create: (token: string, pin: TestPin) => Promise<string>;
  track: (token: string, id: string) => void;
};

// Pins a test creates are removed when it ends, after a failure or a timeout too.
export const test = base.extend<{ testPins: TestPins }>({
  testPins: async ({ request }, use) => {
    const made: { token: string; id: string }[] = [];
    await use({
      create: async (token, pin) => {
        const id = await createPinAs(request, token, pin);
        made.push({ token, id });
        return id;
      },
      track: (token, id) => {
        made.push({ token, id });
      },
    });
    const errors: unknown[] = [];
    for (const { token, id } of made) {
      await removePinAs(request, token, id).catch((error: unknown) => errors.push(error));
    }
    if (errors.length > 0) throw new AggregateError(errors, "Test pin cleanup failed");
  },
});

export { expect } from "@playwright/test";
