/** "1 follower", "3 followers". Pass `plural` for irregular words. */
export const pluralize = (count: number, singular: string, plural?: string) =>
  `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
