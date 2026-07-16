import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./client";

function storage(values: Record<string, string>) {
  const items = new Map(Object.entries(values));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  };
}

describe("api client authentication recovery", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("retries concurrent stale-session requests with an explicitly enabled development identity", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubGlobal("localStorage", storage({
      whisper_auth_user_id: "stale-session-user",
      whisper_dev_user_id: "demo-user",
      whisper_dev_creator_id: "demo-creator",
    }));
    vi.stubGlobal("document", { cookie: "whisper_dev_identity=1" });
    vi.stubGlobal("window", { dispatchEvent: vi.fn(), location: { search: "" } });
    const fetchMock = vi.fn((path: string, options?: RequestInit) => {
      const headers = options?.headers as Record<string, string>;
      return Promise.resolve(headers["X-User-Id"]
        ? new Response(JSON.stringify({ path, items: [] }), { status: 200 })
        : new Response(JSON.stringify({ code: "IDENTITY_REQUIRED", message: "Authentication required" }), { status: 401 }));
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(Promise.all([
      apiClient.get("/api/v1/me/bookmarks"),
      apiClient.get("/api/v1/feed?scope=following"),
    ])).resolves.toEqual([
      { path: "/api/v1/me/bookmarks", items: [] },
      { path: "/api/v1/feed?scope=following", items: [] },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls.slice(2).map((call) => call[1]?.headers)).toEqual([
      expect.objectContaining({ "X-User-Id": "demo-user", "X-Creator-Id": "demo-creator" }),
      expect.objectContaining({ "X-User-Id": "demo-user", "X-Creator-Id": "demo-creator" }),
    ]);
  });

  it("never derives staff authorization headers from browser state", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubGlobal("localStorage", storage({
      whisper_auth_user_id: "local-user",
      whisper_auth_role: "ADMIN",
    }));
    vi.stubGlobal("document", { cookie: "" });
    vi.stubGlobal("window", { dispatchEvent: vi.fn(), location: { search: "" } });
    const fetchMock = vi.fn(() => Promise.resolve(new Response(JSON.stringify({ role: "ADMIN" }), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);

    await apiClient.get("/api/admin/session");

    expect(fetchMock).toHaveBeenCalledWith("/api/admin/session", expect.objectContaining({
      headers: expect.not.objectContaining({ "X-Admin": expect.anything() }),
    }));
  });
});
