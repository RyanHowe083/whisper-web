import type { ConversationMode, PostAudience } from "@/lib/types/api";

export const conversationModeOptions: Array<{ value: ConversationMode; label: string; detail: string }> = [
  { value: "PUBLIC", label: "Everyone", detail: "Anyone can submit and read replies." },
  { value: "JUST_CREATOR", label: "Creator only", detail: "Only you, the sender, and authorized moderators can read each reply." },
  { value: "CREATOR_CURATED", label: "Creator-Curated", detail: "Replies stay private until your team approves them." },
  { value: "FOLLOWERS_ONLY", label: "Followers", detail: "Only current followers can submit and read replies." },
  { value: "FRIENDS_ONLY", label: "Friends", detail: "Only people who follow each other can participate." },
  { value: "TOP_8_ONLY", label: "Top 8", detail: "Only current Top 8 members can participate." },
  { value: "DISABLED", label: "No one", detail: "No new replies are accepted." },
];

export const postAudienceOptions: Array<{ value: PostAudience; label: string }> = [
  { value: "PUBLIC", label: "Everyone" },
  { value: "FOLLOWERS", label: "Followers" },
  { value: "FRIENDS", label: "Friends" },
  { value: "TOP_8", label: "Top 8" },
];

export function requiredReplyVisibility(mode: ConversationMode): "PUBLIC" | "CREATOR_ONLY" {
  return mode === "JUST_CREATOR" ? "CREATOR_ONLY" : "PUBLIC";
}

export function conversationDisclosure(mode: ConversationMode, creatorName: string, audience: PostAudience = "PUBLIC") {
  if (mode === "JUST_CREATOR") {
    return {
      whoCanSee: `Only you, ${creatorName}, and authorized moderators`,
      identityAppears: "Your identity can be hidden from the creator",
      publicAnswer: "The creator can answer publicly only with your separate permission",
      privateResponse: "The creator can respond privately only when you provide a return identity",
    };
  }
  if (mode === "CREATOR_CURATED") {
    return {
      whoCanSee: "The creator team until approved, then the post audience",
      identityAppears: "Your identity appears if the reply is approved",
      publicAnswer: "Approval publishes your reply; it does not create a Public Answer",
      privateResponse: "The creator may respond through available private channels",
    };
  }
  if (mode === "DISABLED") {
    return {
      whoCanSee: "No new replies are accepted",
      identityAppears: "Not applicable",
      publicAnswer: "Not applicable",
      privateResponse: "Not applicable",
    };
  }
  return {
    whoCanSee: mode === "FOLLOWERS_ONLY" || audience === "FOLLOWERS" ? "Current followers" : mode === "FRIENDS_ONLY" || audience === "FRIENDS" ? "Friends who follow each other" : mode === "TOP_8_ONLY" || audience === "TOP_8" ? "Current Top 8 members" : mode === "SUPPORTERS_ONLY" || audience === "SUPPORTERS" ? "Active supporters" : "Everyone",
    identityAppears: "Your profile identity appears with the reply",
    publicAnswer: "This reply is already visible to the post audience",
    privateResponse: "The creator may respond through available private channels",
  };
}
