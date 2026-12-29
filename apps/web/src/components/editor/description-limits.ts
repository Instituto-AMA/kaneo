/** The API caps cycle and milestone descriptions at this many characters. */
export const MAX_DESCRIPTION_LENGTH = 10_000;

export function isDescriptionTooLong(markdown: string) {
  return markdown.trim().length > MAX_DESCRIPTION_LENGTH;
}
