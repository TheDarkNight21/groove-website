// Splits a line of copy round one phrase, so the page can set that phrase in the
// accent colour. Pure: the parts always join back into the original line, and a phrase
// that isn't in the line leaves it whole.

export type Part = { readonly text: string; readonly strong: boolean };

export function emphasize(line: string, phrase: string): readonly Part[] {
  const at = phrase === "" ? -1 : line.indexOf(phrase);
  if (at < 0) return [{ text: line, strong: false }];
  const parts: readonly Part[] = [
    { text: line.slice(0, at), strong: false },
    { text: phrase, strong: true },
    { text: line.slice(at + phrase.length), strong: false },
  ];
  return parts.filter(({ text }) => text !== "");
}
