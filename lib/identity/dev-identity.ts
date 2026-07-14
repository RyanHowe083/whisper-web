export interface DevIdentity {
  userId: string | null;
  creatorId: string | null;
}

const STORAGE_KEY_USER_ID = "whisper_dev_user_id";
const STORAGE_KEY_CREATOR_ID = "whisper_dev_creator_id";
const DEV_COOKIE = "whisper_dev_identity";

export function isDevIdentityModeEnabled(): boolean {
  return typeof document !== "undefined"
    && process.env.NODE_ENV === "development"
    && document.cookie.split(";").some((cookie) => cookie.trim() === `${DEV_COOKIE}=1`);
}

export function enableDevIdentityMode(): void {
  if (typeof document === "undefined" || process.env.NODE_ENV !== "development") return;
  document.cookie = `${DEV_COOKIE}=1; path=/; SameSite=Strict`;
}

export function disableDevIdentityMode(): void {
  if (typeof window === "undefined" || process.env.NODE_ENV !== "development") return;
  localStorage.removeItem(STORAGE_KEY_USER_ID);
  localStorage.removeItem(STORAGE_KEY_CREATOR_ID);
  document.cookie = `${DEV_COOKIE}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict`;
}

export function getDevIdentity(): DevIdentity {
  if (typeof window === "undefined" || process.env.NODE_ENV !== "development") {
    return { userId: null, creatorId: null };
  }

  const params = new URLSearchParams(window.location.search);
  const paramUserId = params.get("dev_user_id");
  const paramCreatorId = params.get("dev_creator_id");

  if (paramUserId || paramCreatorId) enableDevIdentityMode();

  if (paramUserId) {
    localStorage.setItem(STORAGE_KEY_USER_ID, paramUserId);
  }

  if (paramCreatorId) {
    localStorage.setItem(STORAGE_KEY_CREATOR_ID, paramCreatorId);
  }

  if (!isDevIdentityModeEnabled()) return { userId: null, creatorId: null };

  return {
    userId: localStorage.getItem(STORAGE_KEY_USER_ID),
    creatorId: localStorage.getItem(STORAGE_KEY_CREATOR_ID),
  };
}

export function setDevUserId(userId: string): void {
  if (typeof window === "undefined" || process.env.NODE_ENV !== "development") return;
  localStorage.setItem(STORAGE_KEY_USER_ID, userId);
}

export function setDevCreatorId(creatorId: string): void {
  if (typeof window === "undefined" || process.env.NODE_ENV !== "development") return;
  localStorage.setItem(STORAGE_KEY_CREATOR_ID, creatorId);
}

export function clearDevIdentity(): void {
  disableDevIdentityMode();
}

