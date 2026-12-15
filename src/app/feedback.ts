/**
 * The feedback form, on Tally: kept apart from the repository, which is to be private. Its hidden
 * `version` field is filled in from the link.
 */
const FEEDBACK_FORM = 'https://tally.so/r/e5BX7q'

/**
 * The app's build: the package version and the short commit it was built from (`0.0.0+4d9cc72`),
 * set by Vite's `define` in `vite.config.ts`.
 */
export const APP_BUILD: string = __APP_BUILD__

/** The address of the feedback form with its hidden `version` field filled in with `build`. */
export function feedbackUrl(build: string): string {
  return `${FEEDBACK_FORM}?${new URLSearchParams({ version: build })}`
}
