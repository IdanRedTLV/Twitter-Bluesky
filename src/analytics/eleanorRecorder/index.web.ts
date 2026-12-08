/*
 * Dev-only bridge to Eleanor (https://meeteleanor.ai), which owns the app's
 * tracking plan. Eleanor's session recorder records a local session and the
 * analytics events sent during it, so Eleanor can place each event on the
 * screen it fired on. See README.md in this directory.
 */

const ELEANOR_PRODUCT_ID = '9r0NN23GlM7ACx53ca4U'

/**
 * The recorder's upload token. Kept out of the repo: set it in a local `.env`
 * file to turn the recorder on.
 */
const ELEANOR_RECORDER_TOKEN = process.env.EXPO_PUBLIC_ELEANOR_RECORDER_TOKEN

const IS_ENABLED = __DEV__ && !!ELEANOR_RECORDER_TOKEN

/**
 * The recorder captures only requests to Mixpanel's track endpoint, so
 * metrics are mirrored there in Mixpanel's format.
 */
const MIXPANEL_TRACK_URL = 'https://api-js.mixpanel.com/track/'

/**
 * Loads Eleanor's session recorder, which shows a "record" control on
 * localhost. Does nothing outside development or without a token.
 */
export function initEleanorRecorder() {
  const token = ELEANOR_RECORDER_TOKEN
  if (!__DEV__ || !token) return
  import('@meet-eleanor/session-recorder')
    .then(({init_eleanor_session_recorder}) => {
      init_eleanor_session_recorder({
        enabled: true,
        product_id: ELEANOR_PRODUCT_ID,
        token,
      })
    })
    .catch(() => {})
}

/**
 * Mirrors a metric as a Mixpanel track request for the recorder to capture.
 *
 * The recorder reads a request when `fetch` is called, before it is sent. The
 * request's signal is already aborted, so `fetch` rejects at once and nothing
 * leaves the browser. Without a recording in progress nothing reads it.
 */
export function mirrorMetricToEleanorRecorder(
  event: string,
  payload: Record<string, unknown>,
) {
  if (!IS_ENABLED) return
  try {
    const body = JSON.stringify([
      {event, properties: {...payload, time: Date.now() / 1000}},
    ])
    globalThis
      .fetch(MIXPANEL_TRACK_URL, {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: `data=${encodeURIComponent(body)}`,
        signal: AbortSignal.abort(),
      })
      .catch(() => {})
  } catch {}
}
