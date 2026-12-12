import { SOURCE_CODE_URL } from "./source-code";

/** The version a site was built from, as shown on the About page, and where its release notes are. */
export type Release = { number: string; url: string };

/** `tag` is the release tag given at build time (`v1.1.0`); a site built outside a release has none. */
export function releaseOf(tag: string | undefined): Release | undefined {
  if (!tag) return undefined;
  return { number: tag.replace(/^v/, ""), url: `${SOURCE_CODE_URL}/releases/tag/${tag}` };
}
