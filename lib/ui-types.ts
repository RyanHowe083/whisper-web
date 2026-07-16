export type View = "home" | "explore" | "clips" | "inbox" | "profile";

export type InboxTab = "activity" | "responses" | "messages" | "private" | "system";

export type Modal =
  | "create-menu"
  | "create-post"
  | "create-clip"
  | "sign-in"
  | "edit-profile"
  | "public-answer"
  | "lightbox"
  | "inbox-item"
  | null;

export type Audience = "public" | "private";
