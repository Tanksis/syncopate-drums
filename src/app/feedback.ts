/** The public repository, where feedback arrives as issues. */
const REPOSITORY = 'https://github.com/Tanksis/syncopate-drums'

/**
 * The app's build: the package version and the short commit it was built from (`0.0.0+4d9cc72`),
 * set by Vite's `define` in `vite.config.ts`.
 */
export const APP_BUILD: string = __APP_BUILD__

/**
 * The address of a new issue on the feedback form (`.github/ISSUE_TEMPLATE/feedback.yml`) with its
 * App version field filled in with `build`.
 */
export function feedbackUrl(build: string): string {
  const query = new URLSearchParams({ template: 'feedback.yml', version: build })
  return `${REPOSITORY}/issues/new?${query}`
}
