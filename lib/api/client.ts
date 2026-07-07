import { getDevIdentity } from "@/lib/identity/dev-identity";
import { getAuthState } from "@/lib/identity/auth";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const { token } = getAuthState();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (process.env.NODE_ENV === "development") {
    const identity = getDevIdentity();
    if (identity.userId) headers["X-User-Id"] = identity.userId;
    if (identity.creatorId) headers["X-Creator-Id"] = identity.creatorId;
  }
  return headers;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE_URL}${path}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...getAuthHeaders(),
    ...(options.headers as Record<string, string>),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(response.status, body.code ?? "UNKNOWN", body.message ?? response.statusText);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const apiClient = {
  get<T>(path: string): Promise<T> {
    return request<T>(path, { method: "GET" });
  },

  post<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  put<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
      method: "PUT",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  delete<T>(path: string): Promise<T> {
    return request<T>(path, { method: "DELETE" });
  },

  patch<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
      method: "PATCH",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  async upload<T>(path: string, file: File, fieldName = "file"): Promise<T> {
    const url = `${BASE_URL}${path}`;
    const form = new FormData();
    form.append(fieldName, file);
    const headers: Record<string, string> = { ...getAuthHeaders() };
    const response = await fetch(url, { method: "POST", headers, body: form });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new ApiError(response.status, body.code ?? "UNKNOWN", body.message ?? response.statusText);
    }
    return response.json();
  },
};

