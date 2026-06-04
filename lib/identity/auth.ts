const TOKEN_KEY = "whisper_auth_token";
const USER_ID_KEY = "whisper_auth_user_id";

export interface AuthState {
  token: string | null;
  userId: string | null;
}

export function getAuthState(): AuthState {
  if (typeof window === "undefined") return { token: null, userId: null };
  return {
    token: localStorage.getItem(TOKEN_KEY),
    userId: localStorage.getItem(USER_ID_KEY),
  };
}

export function setAuthState(token: string, userId: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_ID_KEY, userId);
}

export function clearAuthState(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_ID_KEY);
}

export function isAuthenticated(): boolean {
  return getAuthState().token !== null;
}

