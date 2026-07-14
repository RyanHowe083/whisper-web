import { describe, expect, it } from "vitest";
import { moveTopEightMember, placeTopEightMember, topEightChanged, topEightSelectionChanged } from "./top-eight";

describe("Top 8 ordering", () => {
  it("moves a member with accessible offset controls", () => {
    expect(moveTopEightMember(["maya", "kairos", "lena"], 2, -1)).toEqual(["maya", "lena", "kairos"]);
    expect(moveTopEightMember(["maya", "kairos"], 0, -1)).toEqual(["maya", "kairos"]);
  });

  it("places a dragged member at the requested position", () => {
    expect(placeTopEightMember(["maya", "kairos", "lena"], 2, 0)).toEqual(["lena", "maya", "kairos"]);
  });

  it("detects additions, removals, and reordered members", () => {
    expect(topEightChanged(["maya", "kairos"], ["maya", "kairos"])).toBe(false);
    expect(topEightChanged(["maya", "kairos"], ["kairos", "maya"])).toBe(true);
    expect(topEightChanged(["maya"], ["maya", "lena"])).toBe(true);
  });

  it("detects lock changes independently of recommendation data", () => {
    const initial = [{ userId: "maya", locked: true }, { userId: "lena", locked: false }];
    expect(topEightSelectionChanged(initial, [{ userId: "maya", locked: true }, { userId: "lena", locked: false }])).toBe(false);
    expect(topEightSelectionChanged(initial, [{ userId: "maya", locked: false }, { userId: "lena", locked: false }])).toBe(true);
    expect(topEightSelectionChanged(initial, [{ userId: "lena", locked: false }, { userId: "maya", locked: true }])).toBe(true);
  });
});
