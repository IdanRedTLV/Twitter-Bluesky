// Sign-in form only; nothing is submitted.
import { startCapture, saveEvents } from "./bsky-events.mjs";

export default async (page) => {
  await page.waitForLoadState("networkidle");
  await startCapture(page, { fresh: true });
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /^sign in$/i }).last().click();
  await page.getByTestId("loginUsernameInput").waitFor();
  await page.waitForTimeout(1200);
  await page.getByTestId("loginUsernameInput").pressSequentially("eleanor-test.bsky.social", { delay: 30 });
  await page.waitForTimeout(1500);
  await saveEvents(page, "Sign in");
};
