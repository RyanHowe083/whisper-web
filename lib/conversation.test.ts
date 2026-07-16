import { describe, expect, it } from "vitest";
import { conversationDisclosure, conversationModeOptions, postAudienceOptions, requiredReplyVisibility } from "./conversation";

describe("conversation privacy", () => {
  it("defaults public modes to public replies", () => {
    expect(requiredReplyVisibility("PUBLIC")).toBe("PUBLIC");
    expect(conversationDisclosure("PUBLIC", "Maya").whoCanSee).toBe("Everyone");
  });

  it("describes Just for You without preselecting reuse consent", () => {
    expect(requiredReplyVisibility("JUST_CREATOR")).toBe("CREATOR_ONLY");
    expect(conversationDisclosure("JUST_CREATOR", "Maya").publicAnswer).toContain("separate permission");
  });

  it("makes curated review visibility explicit", () => {
    expect(conversationDisclosure("CREATOR_CURATED", "Maya").whoCanSee).toContain("until approved");
  });

  it("uses the persisted post audience in disclosure text", () => {
    expect(conversationDisclosure("PUBLIC", "Maya", "FOLLOWERS").whoCanSee).toBe("Current followers");
    expect(conversationDisclosure("FRIENDS_ONLY", "Maya", "FRIENDS").whoCanSee).toContain("Friends");
  });

  it("offers familiar follow-based choices without deferred entitlements", () => {
    expect(conversationModeOptions.map((option) => option.label)).toContain("Friends");
    expect(postAudienceOptions.map((option) => option.label)).toEqual(["Everyone", "Followers", "Friends", "Top 8"]);
    expect(conversationModeOptions.map((option) => option.value)).not.toContain("SUPPORTERS_ONLY");
  });
});
