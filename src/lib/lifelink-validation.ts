import { z } from "zod";

export const BLOOD_GROUPS = ["A_POSITIVE", "A_NEGATIVE", "B_POSITIVE", "B_NEGATIVE", "AB_POSITIVE", "AB_NEGATIVE", "O_POSITIVE", "O_NEGATIVE"] as const;
export const BLOOD_GROUP_LABELS: Record<(typeof BLOOD_GROUPS)[number], string> = {
  A_POSITIVE: "A+", A_NEGATIVE: "A−", B_POSITIVE: "B+", B_NEGATIVE: "B−",
  AB_POSITIVE: "AB+", AB_NEGATIVE: "AB−", O_POSITIVE: "O+", O_NEGATIVE: "O−",
};
export const bloodGroupSchema = z.enum(BLOOD_GROUPS);
export const urgencySchema = z.enum(["NORMAL", "URGENT", "CRITICAL"]);
export const availabilitySchema = z.enum(["AVAILABLE", "UNAVAILABLE"]);
export const requestStatusSchema = z.enum(["OPEN", "IN_PROGRESS", "FULFILLED", "EXPIRED", "CANCELLED"]);

export function canEditOrCancelRequest(status: string) {
  return status === "OPEN";
}

export function canSearchRequestMatches(status: string) {
  return status === "OPEN" || status === "IN_PROGRESS";
}

export function isLifeLinkAccountActive(status: string) {
  return status === "ACTIVE";
}

export const bloodRequestFormSchema = z.object({
  bloodGroup: bloodGroupSchema,
  unitsRequired: z.coerce.number().int().positive("Enter at least one unit."),
  urgency: urgencySchema,
  requiredBy: z.string().min(1, "Choose when blood is needed."),
  city: z.string().trim().min(1, "Enter a city."),
  state: z.string().trim().min(1, "Enter a state or region."),
  area: z.string().trim().optional(),
  description: z.string().trim().max(500, "Keep the note under 500 characters.").optional(),
});

export function isFutureDate(value: string, now = Date.now()) {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && parsed > now;
}