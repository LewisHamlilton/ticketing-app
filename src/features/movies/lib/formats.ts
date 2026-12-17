import { AuditoriumFormat } from "@/generated/prisma/client";

export const formatLabels: Record<AuditoriumFormat, string> = {
  STANDARD: "2D",
  PREMIUM_LARGE_FORMAT: "Premium Large Format",
  IMMERSIVE_AUDIO: "Immersive Audio",
  PANORAMIC: "Panoramic Screen",
  EVENT: "Event",
  TWO_D: "2D",
  THREE_D: "3D",
  IMAX: "IMAX",
  IMAX_3D: "IMAX 3D",
  IMAX_LASER: "IMAX Laser",
  DOLBY_CINEMA: "Dolby Cinema",
  FOUR_DX: "4DX",
  MX4D: "MX4D",
  SCREENX: "ScreenX",
  OTHER: "Other format",
};

export const formatOptions = Object.entries(formatLabels).map(
  ([value, label]) => ({ value: value as AuditoriumFormat, label }),
);

export function displayFormat(
  format: AuditoriumFormat,
  customFormatLabel?: string | null,
) {
  return format === AuditoriumFormat.OTHER && customFormatLabel?.trim()
    ? customFormatLabel.trim()
    : formatLabels[format];
}
