import { describe, it, expect, beforeAll } from "vitest";
import { drizzle } from "drizzle-orm/mysql2";
import { izakayas, seatAvailability, staff } from "../drizzle/schema";
import * as db from "../server/db";

describe("Izakaya API", () => {
  it("should get all izakayas with availability", async () => {
    const result = await db.getAllIzakayasWithAvailability();
    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("id");
      expect(result[0]).toHaveProperty("name");
      expect(result[0]).toHaveProperty("latitude");
      expect(result[0]).toHaveProperty("longitude");
    }
  });

  it("should get seat availability for a specific izakaya", async () => {
    const allIzakayas = await db.getAllIzakayasWithAvailability();
    if (allIzakayas.length > 0) {
      const firstIzakaya = allIzakayas[0];
      const availability = await db.getSeatAvailability(firstIzakaya.id);
      expect(availability).toBeDefined();
      if (availability) {
        expect(availability).toHaveProperty("availableSeats");
        expect(availability).toHaveProperty("isFull");
      }
    }
  });

  it("should update seat availability", async () => {
    const allIzakayas = await db.getAllIzakayasWithAvailability();
    if (allIzakayas.length > 0) {
      const firstIzakaya = allIzakayas[0];
      await db.updateSeatAvailability(firstIzakaya.id, 5, false);
      const updated = await db.getSeatAvailability(firstIzakaya.id);
      expect(updated?.availableSeats).toBe(5);
      expect(updated?.isFull).toBe(false);
    }
  });

  it("should authenticate staff with correct PIN", async () => {
    const allIzakayas = await db.getAllIzakayasWithAvailability();
    if (allIzakayas.length > 0) {
      const firstIzakaya = allIzakayas[0];
      const staffMember = await db.authenticateStaff(firstIzakaya.id, "1234");
      expect(staffMember).toBeDefined();
      if (staffMember) {
        expect(staffMember.izakayaId).toBe(firstIzakaya.id);
      }
    }
  });

  it("should fail to authenticate staff with wrong PIN", async () => {
    const allIzakayas = await db.getAllIzakayasWithAvailability();
    if (allIzakayas.length > 0) {
      const firstIzakaya = allIzakayas[0];
      const staffMember = await db.authenticateStaff(firstIzakaya.id, "9999");
      expect(staffMember).toBeNull();
    }
  });
});
