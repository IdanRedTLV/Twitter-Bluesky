# Eleanor session recorder

[Eleanor](https://meeteleanor.ai) holds this app's tracking plan (product
"Bluesky", id `9r0NN23GlM7ACx53ca4U`). To place each event on the screen it
fires on, Eleanor needs recordings of the app's main flows, with the events
the app sent during them.

This module wires Eleanor's dev-only recorder (`@meet-eleanor/session-recorder`)
into the web app:

- `initEleanorRecorder()` (called from `index.web.ts`) loads the recorder,
  which adds a record control to the page.
- `mirrorMetricToEleanorRecorder()` (called from `MetricsClient.track`) copies
  each metric into a Mixpanel-format request, because the recorder captures
  only Mixpanel requests. The request is aborted before it is sent, so nothing
  goes to Mixpanel. Real metrics still go to `METRICS_API_HOST` as usual.

Both do nothing on native, in production builds, or without a token.

## Recording a flow

1. Put the recorder token in your local `.env` (never commit it):
   `EXPO_PUBLIC_ELEANOR_RECORDER_TOKEN=elr_rec_...`
2. `pnpm web`, open the app on `http://localhost:...`, and sign in with a test
   account (never a real user's).
3. Start the recorder, allow it to capture the tab, keep "Include analytics
   event tracking" checked, and click through one flow (under two minutes).
4. Stop. The recording uploads to Eleanor's board for review.
