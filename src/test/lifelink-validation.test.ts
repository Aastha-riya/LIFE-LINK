import { describe, expect, it } from "vitest";
import { bloodGroupSchema, bloodRequestFormSchema, canEditOrCancelRequest, canSearchRequestMatches, isFutureDate, isLifeLinkAccountActive } from "@/lib/lifelink-validation";

describe("LifeLink blood coordination rules", () => {
  it("accepts only one of the eight exact blood groups", () => {
    expect(bloodGroupSchema.safeParse("O_NEGATIVE").success).toBe(true);
    expect(bloodGroupSchema.safeParse("O_POSITIVE").success).toBe(true);
    expect(bloodGroupSchema.safeParse("UNIVERSAL_DONOR").success).toBe(false);
    expect(bloodGroupSchema.safeParse("A_POSITIVE").success).toBe(true);
  });

  it("requires a positive whole number of units", () => {
    const request = { bloodGroup: "O_POSITIVE", urgency: "NORMAL", requiredBy: "2027-01-01T10:00", city: "Kolkata", state: "West Bengal" };
    expect(bloodRequestFormSchema.safeParse({ ...request, unitsRequired: "1" }).success).toBe(true);
    expect(bloodRequestFormSchema.safeParse({ ...request, unitsRequired: "0" }).success).toBe(false);
    expect(bloodRequestFormSchema.safeParse({ ...request, unitsRequired: "1.5" }).success).toBe(false);
  });

  it("rejects a deadline that is not strictly in the future", () => {
    const now = Date.parse("2026-12-19T17:00:00Z");
    expect(isFutureDate("2026-12-19T17:00:01Z", now)).toBe(true);
    expect(isFutureDate("2026-12-19T17:00:00Z", now)).toBe(false);
    expect(isFutureDate("not-a-date", now)).toBe(false);
  });

  it("only lets open requests be edited or cancelled", () => {
    expect(canEditOrCancelRequest("OPEN")).toBe(true);
    expect(canEditOrCancelRequest("IN_PROGRESS")).toBe(false);
    expect(canEditOrCancelRequest("CANCELLED")).toBe(false);
  });

  it("allows matching only while requests are open or in progress", () => {
    expect(canSearchRequestMatches("OPEN")).toBe(true);
    expect(canSearchRequestMatches("IN_PROGRESS")).toBe(true);
    expect(canSearchRequestMatches("FULFILLED")).toBe(false);
    expect(canSearchRequestMatches("EXPIRED")).toBe(false);
    expect(canSearchRequestMatches("CANCELLED")).toBe(false);
  });

  it("allows LifeLink access only for active accounts", () => {
    expect(isLifeLinkAccountActive("ACTIVE")).toBe(true);
    expect(isLifeLinkAccountActive("INACTIVE")).toBe(false);
    expect(isLifeLinkAccountActive("BANNED")).toBe(false);
    expect(isLifeLinkAccountActive("UNKNOWN")).toBe(false);
  });
});