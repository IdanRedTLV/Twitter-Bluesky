// Logged-out browsing: landing, Discover feed, a post thread, a profile.
import { startCapture, saveEvents } from "./bsky-events.mjs";

export default async (page) => {
  await page.waitForLoadState("networkidle");
  await startCapture(page, { fresh: true });
  await page.waitForTimeout(1500);
  await page.getByText("Explore the app").first().click();
  await page.locator('[data-testid^="feedItem-by-"]').first().waitFor();
  await page.waitForTimeout(1500);
  await page.mouse.wheel(0, 1200);
  await page.waitForTimeout(1500);
  await page.mouse.wheel(0, -1200);
  await page.waitForTimeout(800);
  // Open the first post's thread from its timestamp link.
  await page.locator('[data-testid^="feedItem-by-"] a[href*="/post/"]:visible').first().click();
  await page.waitForTimeout(2500);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(1200);
  // Then its author's profile.
  await page.locator('a[href^="/profile/"]:not([href*="/post/"]):visible').first().click();
  await page.waitForTimeout(2500);
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(1500);
  await page.goBack();
  await page.waitForTimeout(1200);
  await saveEvents(page, "Explore logged out");
};
