import { describe, it, expect } from "vitest";
import { calculateDistance, formatDistance, sortByDistance } from "../lib/location-utils";

describe("Location Utils", () => {
  describe("calculateDistance", () => {
    it("should calculate distance between two points correctly", () => {
      // 東京駅から新宿駅までの距離（約7.5km）
      const tokyoLat = 35.6812;
      const tokyoLon = 139.7671;
      const shinjukuLat = 35.6896;
      const shinjukuLon = 139.7006;

      const distance = calculateDistance(tokyoLat, tokyoLon, shinjukuLat, shinjukuLon);

      // 約7000-8000メートルの範囲内であることを確認
      expect(distance).toBeGreaterThan(6000);
      expect(distance).toBeLessThan(9000);
    });

    it("should return 0 for same coordinates", () => {
      const distance = calculateDistance(35.6812, 139.7671, 35.6812, 139.7671);
      expect(distance).toBe(0);
    });
  });

  describe("formatDistance", () => {
    it("should format distance less than 1km in meters", () => {
      expect(formatDistance(500)).toBe("500m");
      expect(formatDistance(999)).toBe("999m");
    });

    it("should format distance 1km or more in kilometers", () => {
      expect(formatDistance(1000)).toBe("1.0km");
      expect(formatDistance(1500)).toBe("1.5km");
      expect(formatDistance(2345)).toBe("2.3km");
    });

    it("should round meters to nearest integer", () => {
      expect(formatDistance(123.4)).toBe("123m");
      expect(formatDistance(123.6)).toBe("124m");
    });
  });

  describe("sortByDistance", () => {
    it("should sort items by distance from current location", () => {
      const items = [
        { name: "Far", latitude: "35.7000", longitude: "139.8000" },
        { name: "Near", latitude: "35.6820", longitude: "139.7680" },
        { name: "Medium", latitude: "35.6900", longitude: "139.7700" },
      ];

      const currentLat = 35.6812;
      const currentLon = 139.7671;

      const sorted = sortByDistance(items, currentLat, currentLon);

      expect(sorted[0].name).toBe("Near");
      expect(sorted[2].name).toBe("Far");
      expect(sorted[0].distance).toBeLessThan(sorted[1].distance);
      expect(sorted[1].distance).toBeLessThan(sorted[2].distance);
    });

    it("should add distance property to each item", () => {
      const items = [{ name: "Test", latitude: "35.6812", longitude: "139.7671" }];

      const sorted = sortByDistance(items, 35.6812, 139.7671);

      expect(sorted[0]).toHaveProperty("distance");
      expect(typeof sorted[0].distance).toBe("number");
    });
  });
});
