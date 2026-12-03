export const SLIDE_CUE_ICON = "🎞️";
// An invisible emoji tag keeps the cue editable as one symbol and distinct from a regular emoji.
export const SLIDE_CUE_MARKER = `${SLIDE_CUE_ICON}\u{e0073}\u{e007f}`;

export function splitSlideCues(source: string): { markdown: string; cueOffsets: number[] } {
  const parts = source.split(SLIDE_CUE_MARKER);
  const cueOffsets: number[] = [];
  let offset = parts[0].length;
  for (const part of parts.slice(1)) {
    cueOffsets.push(offset);
    offset += part.length;
  }
  return { markdown: parts.join(""), cueOffsets };
}
