import { getAuthState } from "@/lib/identity/auth";
import { getDevIdentity } from "@/lib/identity/dev-identity";

export function getLiveConnectHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const { token } = getAuthState();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (process.env.NODE_ENV === "development") {
    const identity = getDevIdentity();
    if (identity.userId) headers["X-User-Id"] = identity.userId;
    if (identity.creatorId) headers["X-Creator-Id"] = identity.creatorId;
  }
  return headers;
}
