import { disableDevIdentityMode } from "@/lib/identity/dev-identity";

const USER_ID_KEY = "whisper_auth_user_id";
const CREATOR_ID_KEY = "whisper_auth_creator_id";
const ROLE_KEY = "whisper_auth_role";

export interface AuthState {
  userId: string | null;
  creatorId: string | null;
  role: string | null;
}

export function getAuthState(): AuthState {
  if (typeof window === "undefined") return { userId: null, creatorId: null, role: null };
  return {
    userId: localStorage.getItem(USER_ID_KEY),
    creatorId: localStorage.getItem(CREATOR_ID_KEY),
    role: localStorage.getItem(ROLE_KEY),
  };
}

export function setAuthState(userId: string, creatorId?: string | null, role?: string | null): void {
  if (typeof window === "undefined") return;
  disableDevIdentityMode();
  localStorage.setItem(USER_ID_KEY, userId);
  if (creatorId) {
    localStorage.setItem(CREATOR_ID_KEY, creatorId);
  } else {
    localStorage.removeItem(CREATOR_ID_KEY);
  }
  if (role) {
    localStorage.setItem(ROLE_KEY, role);
  } else {
    localStorage.removeItem(ROLE_KEY);
  }
}

export function clearAuthState(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem(CREATOR_ID_KEY);
  localStorage.removeItem(ROLE_KEY);
}

export function isCreator(): boolean {
  const { role } = getAuthState();
  return role === "CREATOR";
}

export async function logout(): Promise<void> {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
  } finally {
    clearAuthState();
    disableDevIdentityMode();
  }
}
