import { z } from "zod";
import { BLOOD_GROUPS, availabilitySchema, urgencySchema } from "@/lib/lifelink-validation";

const locationSchema = z.enum(["SAME_CITY", "SAME_STATE", "DIFFERENT_STATE"]);
export const matchCandidateSchema = z.object({
  sourceType: z.enum(["DONOR", "BLOOD_BANK"]),
  sourceId: z.number(),
  organizationName: z.string().nullable(),
  bloodGroup: z.enum(BLOOD_GROUPS),
  city: z.string(),
  state: z.string(),
  availableUnits: z.number().nullable(),
  availabilityStatus: availabilitySchema.optional(),
  fulfillmentPotential: z.enum(["FULL", "PARTIAL", "NOT_APPLICABLE"]),
  locationRelevance: locationSchema,
  matchReasons: z.array(z.string()),
});

export const requestMatchesSchema = z.object({
  requestId: z.number(),
  bloodGroup: z.enum(BLOOD_GROUPS),
  unitsRequired: z.number(),
  urgency: urgencySchema,
  status: z.string(),
  requestCity: z.string(),
  requestState: z.string(),
  bloodBankMatches: z.array(matchCandidateSchema),
  donorMatches: z.array(matchCandidateSchema),
  totalBloodBankMatches: z.number(),
  totalDonorMatches: z.number(),
});

export const inboxMatchesSchema = z.array(z.object({
  matchId: z.number(),
  requestId: z.number(),
  sourceType: z.enum(["DONOR", "BLOOD_BANK"]),
  status: z.enum(["REQUESTED", "ACCEPTED", "DECLINED", "CANCELLED", "COMPLETED"]),
  createdAt: z.string(),
  updatedAt: z.string(),
  bloodGroup: z.enum(BLOOD_GROUPS),
  unitsRequired: z.number(),
  urgency: urgencySchema,
  requesterSide: z.boolean(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  sourceName: z.string().nullable(),
}));

export const discoverySchema = z.object({
  donors: z.array(z.object({
    donorId: z.number(), bloodGroup: z.enum(BLOOD_GROUPS), city: z.string(), state: z.string(),
    availabilityStatus: availabilitySchema, locationRelevance: locationSchema,
  })),
  bloodBanks: z.array(z.object({
    bloodBankId: z.number(), organizationName: z.string(), city: z.string(), state: z.string(),
    postalCode: z.string(), bloodGroup: z.string().nullable(), availableUnits: z.number().nullable(),
    status: z.string(), verificationStatus: z.string(), locationRelevance: locationSchema,
  })),
  donorTotal: z.number(),
  bloodBankTotal: z.number(),
  page: z.number(),
  size: z.number(),
});

export type RequestMatches = z.infer<typeof requestMatchesSchema>;
export type MatchCandidate = z.infer<typeof matchCandidateSchema>;
export type InboxMatch = z.infer<typeof inboxMatchesSchema>[number];
export type DiscoveryResult = z.infer<typeof discoverySchema>;