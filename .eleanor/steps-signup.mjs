// Sign-up up to the captcha step. Fake details; the account is never created.
import { startCapture, saveEvents } from "./bsky-events.mjs";

export default async (page) => {
  await page.waitForLoadState("networkidle");
  await startCapture(page, { fresh: true });
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /create account/i }).last().click();
  await page.getByTestId("emailInput").waitFor();
  await page.waitForTimeout(1000);
  await page.getByTestId("emailInput").pressSequentially("eleanor.test@example.com", { delay: 20 });
  await page.getByTestId("passwordInput").pressSequentially("not-a-real-password-123", { delay: 20 });
  await page.getByTestId("date").fill("1995-06-15");
  await page.waitForTimeout(1000);
  await page.getByTestId("nextBtn").click();
  await page.getByTestId("handleInput").waitFor();
  await page.waitForTimeout(1000);
  await page.getByTestId("handleInput").pressSequentially("eltest" + Date.now().toString(36), { delay: 40 });
  await page.waitForTimeout(2500);
  await page.getByTestId("nextBtn").click();
  await page.waitForTimeout(4000);
  await saveEvents(page, "Sign up");
};
