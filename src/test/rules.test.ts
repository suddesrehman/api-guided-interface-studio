import { describe, expect, it } from "vitest";

import { assetUrl, buildUrl } from "@/lib/api";
import { clean, goalPercent } from "@/lib/format";

describe("API addresses", () => {
  it("prefixes routes with the base address and leaves out empty filters", () => {
    expect(buildUrl("/api/workouts", { q: "", category: "cardio", page: 2, tag: undefined }, "http://localhost:5000")).toBe(
      "http://localhost:5000/api/workouts?category=cardio&page=2",
    );
  });
  it("serves uploaded pictures from the API and leaves full links alone", () => {
    expect(assetUrl("/uploads/profiles/profile-123.jpg")).toBe("http://localhost:5000/uploads/profiles/profile-123.jpg");
    expect(assetUrl("https://cdn.example.com/a.png")).toBe("https://cdn.example.com/a.png");
  });
});

describe("Goal progress", () => {
  it("is the share of the target reached, capped at 100%", () => {
    expect(goalPercent(85, 100)).toBe(85);
    expect(goalPercent(120, 100)).toBe(100);
    expect(goalPercent(undefined, 100)).toBe(0);
    expect(goalPercent(5, 0)).toBe(0);
  });
});

describe("Request bodies", () => {
  it("do not send optional fields left empty", () => {
    expect(clean({ title: "Push Day", notes: "", durationMinutes: undefined, caloriesBurned: 0 })).toEqual({ title: "Push Day", caloriesBurned: 0 });
  });
});
