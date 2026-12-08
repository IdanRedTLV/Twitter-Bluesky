/**
 * Eleanor's session recorder only runs in a desktop browser on localhost, so
 * on native both of these are no-ops. See `index.web.ts`.
 */

/**
 * Loads Eleanor's dev-only session recorder. Web only.
 */
export function initEleanorRecorder() {}

/**
 * Mirrors a metric so Eleanor's recorder can capture it. Web only.
 */
export function mirrorMetricToEleanorRecorder(
  _event: string,
  _payload: Record<string, unknown>,
) {}
