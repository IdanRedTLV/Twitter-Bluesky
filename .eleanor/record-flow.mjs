// Eleanor flow recorder (from Eleanor's get_recording_script).
// Needs: npm i -D playwright && npx playwright install ffmpeg
//
//   node .eleanor/record-flow.mjs sign-in <app_url>
//     Opens a browser window on the app. The user signs in, then closes the window.
//     The session is kept in .eleanor/recorder-profile for the recordings.
//
//   node .eleanor/record-flow.mjs record <app_url> <flow_name> [steps.mjs]
//     Records one flow to .eleanor/recordings/<flow_name>/recording.webm and recording.json
//     (started_at, duration_seconds and the Mixpanel requests the app sent).
//     With steps.mjs (export default async (page) => { ... }) the steps run and the window
//     closes by itself; without it, the user clicks through the flow and closes the window.
//
// Env: ELEANOR_TRACK_MATCH  regex of the tracking request URL (default: Mixpanel's /track),
//      e.g. for a proxy: ELEANOR_TRACK_MATCH="/api/mp/track"
//      ELEANOR_BROWSER      "chrome" (default, the installed Chrome) or "chromium"
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const ROOT = path.resolve(".eleanor");
const PROFILE = path.join(ROOT, "recorder-profile");
const TRACK_MATCH = new RegExp(process.env.ELEANOR_TRACK_MATCH || "mixpanel\\.com/track");
const VIEWPORT = { width: 1280, height: 800 };
const [mode, app_url, flow_name, steps_path] = process.argv.slice(2);

const launch = async (options = {}) => {
  const base = { headless: false, viewport: VIEWPORT, ...options };
  const channel = process.env.ELEANOR_BROWSER || "chrome";
  try {
    return await chromium.launchPersistentContext(PROFILE, channel === "chromium" ? base : { ...base, channel });
  } catch (error) {
    if (channel === "chromium") throw error;
    console.warn("Chrome didn't start (" + error.message.split("\n")[0] + "); trying Playwright's Chromium.");
    return chromium.launchPersistentContext(PROFILE, base);
  }
};

const first_page = async (context) => context.pages()[0] ?? (await context.newPage());

if (!app_url || !["sign-in", "record"].includes(mode) || (mode === "record" && !flow_name)) {
  console.error("Usage: node .eleanor/record-flow.mjs sign-in <app_url> | record <app_url> <flow_name> [steps.mjs]");
  process.exit(1);
}
fs.mkdirSync(PROFILE, { recursive: true });

if (mode === "sign-in") {
  const context = await launch();
  const page = await first_page(context);
  await page.goto(app_url);
  console.log("Sign in in the browser window, then close it.");
  await context.waitForEvent("close", { timeout: 0 });
  console.log("Signed in; the session is kept for the recordings.");
  process.exit(0);
}

const out_dir = path.join(ROOT, "recordings", flow_name.replace(/[^a-z0-9]+/gi, "-").toLowerCase());
fs.rmSync(out_dir, { recursive: true, force: true });
fs.mkdirSync(out_dir, { recursive: true });

const captured_requests = [];
const context = await launch({ recordVideo: { dir: out_dir, size: VIEWPORT } });
const started_at_ms = Date.now();
context.on("request", (request) => {
  if (!TRACK_MATCH.test(request.url())) return;
  captured_requests.push({ url: request.url(), body: request.postData() ?? undefined, time: Date.now() });
});
const page = await first_page(context);
await page.goto(app_url);

if (steps_path) {
  const { default: steps } = await import(path.resolve(steps_path));
  await steps(page);
  // let the last events go out
  await page.waitForTimeout(2000);
  await context.close();
} else {
  console.log("Recording " + flow_name + ": click through the flow, then close the window.");
  await context.waitForEvent("close", { timeout: 0 });
}

const video_path = await page.video()?.path();
const recording_path = path.join(out_dir, "recording.webm");
if (video_path && video_path !== recording_path) fs.renameSync(video_path, recording_path);
const info = {
  flow_name,
  started_at: new Date(started_at_ms).toISOString(),
  duration_seconds: Math.round((Date.now() - started_at_ms) / 100) / 10,
  captured_requests,
};
fs.writeFileSync(path.join(out_dir, "recording.json"), JSON.stringify(info, null, 2));
console.log(
  "Saved " + recording_path + " (" + info.duration_seconds + "s) and " + captured_requests.length + " tracking requests to recording.json.",
);
process.exit(0);
