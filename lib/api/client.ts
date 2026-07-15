import { getDevIdentity, isDevIdentityModeEnabled } from "../identity/dev-identity";
import { clearAuthState, getAuthState } from "../identity/auth";

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (process.env.NODE_ENV === "development") {
    const auth = getAuthState();
    if (auth.role === "ADMIN" || auth.role === "MODERATOR") headers["X-Admin"] = "true";
    if (auth.userId) return headers;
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
  const url = path;
  const hadAuthState = Boolean(getAuthState().userId);
  const retryWithDevIdentity = process.env.NODE_ENV === "development" && hadAuthState && isDevIdentityModeEnabled();

  const send = () => fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...(options.headers as Record<string, string>),
    },
    credentials: "same-origin",
  });
  let response = await send();

  if (response.status === 401 && hadAuthState) {
    clearAuthState();
    window.dispatchEvent(new Event("storage"));
    if (retryWithDevIdentity) response = await send();
  }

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
  get<T>(path: string, options: RequestInit = {}): Promise<T> {
    return request<T>(path, { ...options, method: "GET" });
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
    const url = path;
    const form = new FormData();
    form.append(fieldName, file);
    const headers: Record<string, string> = { ...getAuthHeaders() };
    const response = await fetch(url, { method: "POST", headers, body: form, credentials: "same-origin" });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new ApiError(response.status, body.code ?? "UNKNOWN", body.message ?? response.statusText);
    }
    return response.json();
  },

  uploadForm<T>(
    path: string,
    file: File,
    fields: Record<string, string>,
    headers: Record<string, string>,
    onProgress?: (percent: number) => void,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append("file", file);
      Object.entries(fields).forEach(([key, value]) => form.append(key, value));
      const request = new XMLHttpRequest();
      request.open("POST", path);
      request.withCredentials = true;
      Object.entries({ ...getAuthHeaders(), ...headers }).forEach(([key, value]) => request.setRequestHeader(key, value));
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress?.(Math.round(event.loaded / event.total * 100));
      };
      request.onerror = () => reject(new ApiError(0, "NETWORK_ERROR", "The upload could not reach Whisper."));
      request.onload = () => {
        let body: Record<string, unknown> = {};
        try { body = request.responseText ? JSON.parse(request.responseText) as Record<string, unknown> : {}; } catch { body = {}; }
        if (request.status < 200 || request.status >= 300) {
          reject(new ApiError(
            request.status,
            typeof body.code === "string" ? body.code : "UNKNOWN",
            typeof body.message === "string" ? body.message : request.statusText,
          ));
          return;
        }
        resolve(body as T);
      };
      request.send(form);
    });
  },
};

