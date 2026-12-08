// Bluesky sends its own analytics (POST {events} to events.bsky.app/t, by
// sendBeacon or fetch), not Mixpanel. These helpers keep a copy of each event
// in the page instead of sending it, so recordings don't reach Bluesky's
// production metrics, and save them next to the recording for Eleanor.
import fs from "node:fs";
import path from "node:path";

const capture = () => {
  if (window.__eleanorEvents) return;
  window.__eleanorEvents = JSON.parse(sessionStorage.getItem("__eleanorEvents") || "[]");
  const isTrack = (url) => /events\.bsky\.app\/t$/.test(String(url));
  const keep = (body) => {
    try {
      for (const e of JSON.parse(body).events || []) {
        // Experiment exposures are not UI events.
        if (String(e.event).startsWith("feature:")) continue;
        window.__eleanorEvents.push({ name: String(e.event), properties: e.payload || {}, time: e.time });
      }
      sessionStorage.setItem("__eleanorEvents", JSON.stringify(window.__eleanorEvents));
    } catch {}
  };
  const beacon = navigator.sendBeacon?.bind(navigator);
  navigator.sendBeacon = (url, data) => {
    if (!isTrack(url)) return beacon(url, data);
    if (data instanceof Blob) data.text().then(keep);
    else keep(String(data));
    return true;
  };
  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input?.url;
    if (!isTrack(url)) return realFetch(input, init);
    keep(init?.body);
    return Promise.resolve(new Response("{}", { status: 200 }));
  };
};

/**
 * Call first in a steps file: installs the capture and reloads the app with it.
 * With fresh, the app's local storage is cleared first, so it starts logged out
 * on the landing screen as on a first visit.
 */
export async function startCapture(page, { fresh = false } = {}) {
  if (fresh) await page.evaluate(() => localStorage.clear());
  await page.addInitScript(capture);
  await page.reload({ waitUntil: "networkidle" });
}

/**
 * Call last: hides the tab so the app flushes its queued events, then writes
 * them to .eleanor/recordings/<flow>/events.json.
 */
export async function saveEvents(page, flow_name) {
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(1500);
  const events = await page.evaluate(() => window.__eleanorEvents || []);
  const dir = path.resolve(".eleanor", "recordings", flow_name.replace(/[^a-z0-9]+/gi, "-").toLowerCase());
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "events.json"), JSON.stringify(events, null, 2));
  console.log("Captured " + events.length + " Bluesky events for " + flow_name + ".");
}
