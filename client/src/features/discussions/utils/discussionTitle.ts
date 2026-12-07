/**
 * Threads made automatically for an upload were titled "Discussion: <name>".
 * Show them by the name alone; the page already says it's a discussion.
 */
export const discussionTitle = (title?: string | null): string =>
  (title ?? "").replace(/^\s*discussion:\s*/i, "") || (title ?? "");
