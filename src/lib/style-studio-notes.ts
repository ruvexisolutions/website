import type { SelectedStyleBookingChoice } from "@/components/style-studio/StyleStudioBookingSummary";

const STYLE_TAG_REGEX = /^\[AI Style Studio Preference\][^\n]*$/gm;

/**
 * Updates booking notes with the customer's approved Style Studio textual preference.
 * Always strips previous generated Style Studio notes first; when shareWithStylist is false,
 * removes any prior generated preference while preserving unrelated manual customer notes.
 */
export function mergeStyleStudioPreferenceNote(
  existingNotes: string,
  choice: SelectedStyleBookingChoice
): string {
  const manualNotes = (existingNotes || "")
    .replace(STYLE_TAG_REGEX, "")
    .replace(/\n{2,}/g, "\n")
    .trim();

  if (!choice.shareWithStylist) {
    return manualNotes;
  }

  const colorPart =
    choice.hairColor && choice.hairColor !== "Keep my natural colour"
      ? ` | Colour: ${choice.hairColor}`
      : "";
  const notePart = choice.customerNote?.trim() ? ` | Note: ${choice.customerNote.trim()}` : "";
  const tag = `[AI Style Studio Preference] Style: ${choice.hairstyleName}${colorPart}${notePart}`;

  return manualNotes ? `${manualNotes}\n${tag}` : tag;
}
