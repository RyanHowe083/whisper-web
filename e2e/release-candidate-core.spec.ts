import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

const password = "WhisperDev123!";
const seededPassword = process.env.DEV_TEST_ACCOUNT_PASSWORD;
const imageFile = path.resolve("public/assets/afterglow-thumbnails.png");
const videoFile = path.resolve("../whisper-core/src/test/resources/media/valid-vp8.webm");

function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
}

async function register(page: Page, email: string) {
  await page.goto("/register");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page).toHaveURL(/\?view=home$/);
}

async function becomeCreator(page: Page, displayName: string) {
  await page.goto("/onboarding/creator");
  await page.getByPlaceholder("Your public name").fill(displayName);
  await page.getByPlaceholder("One line about you").fill("Release candidate creator");
  await page.getByRole("button", { name: "Activate Creator Tools" }).click();
  await expect(page).toHaveURL(/\/creator\/profile$/);
}

async function login(page: Page, email: string, accountPassword = password) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(accountPassword);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL(/(?:\?view=home|\/creator\/inbox)$/);
}

test("guest browsing is intentional and restricted actions do not generate 401 responses", async ({ page }) => {
  const unauthorized: string[] = [];
  page.on("response", (response) => { if (response.status() === 401) unauthorized.push(response.url()); });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your feed starts when you sign in" })).toBeVisible();
  await page.getByRole("button", { name: "Create", exact: true }).last().click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Sign in to join the conversation" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await page.goto("/?view=explore");
  await expect(page.getByRole("heading", { name: "Explore", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Follow", exact: true }).first().click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Sign in to join the conversation" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await page.goto("/?view=inbox");
  await expect(page.getByRole("heading", { name: "Sign in to see your Replies" })).toBeVisible();
  await page.goto("/?view=profile");
  await expect(page.getByRole("heading", { name: "Make Whisper yours" })).toBeVisible();
  await page.goto("/?view=clips");
  await expect(page.getByRole("heading", { name: "Clips", exact: true })).toBeVisible();
  expect(unauthorized).toEqual([]);
});

test("register, logout, login, settings, carousel posts, direct Clips, and retryable upload failure", async ({ page }) => {
  test.setTimeout(90000);
  const email = uniqueEmail("rc-creator");
  const displayName = `RC Creator ${Date.now()}`;
  await register(page, email);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: /Sign out/i }).first().click();
  await expect(page).toHaveURL(/\/login$/);

  await login(page, email);
  await expect(page).toHaveURL(/\?view=home$/);
  await becomeCreator(page, displayName);

  const bio = page.getByLabel("Bio");
  const originalBio = await bio.inputValue();
  await bio.fill("Discard this value");
  await page.getByRole("button", { name: "Discard" }).click();
  await expect(bio).toHaveValue(originalBio);

  await page.getByText("Profile photo", { exact: true }).locator("..").getByLabel("Choose image").setInputFiles(imageFile);
  await page.getByLabel("Tagline").fill("Private beta ready");
  await page.getByRole("button", { name: "Save Profile" }).click();
  await expect(page.getByText("Profile settings saved.")).toBeVisible();
  await expect(page.locator(".profile-media-preview .media-fallback").first()).toHaveCount(0);

  let uploadAttempts = 0;
  await page.route("**/api/creator/posts/*/media", async (route) => {
    uploadAttempts += 1;
    if (uploadAttempts === 2) {
      await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "UPLOAD_FAILED", message: "Test upload failure" }) });
      return;
    }
    await route.continue();
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Post/ }).click();
  const imagePost = `Image post ${Date.now()}`;
  await page.getByPlaceholder("What’s happening in your world?").fill(imagePost);
  await page.locator(".upload-zone input").setInputFiles([imageFile, imageFile]);
  await expect(page.locator(".carousel-composer-preview > div")).toHaveCount(2);
  await page.getByRole("button", { name: "Upload & publish" }).click();
  await expect(page.getByText(/Your draft is safe/)).toBeVisible();
  await page.getByRole("button", { name: "Upload & publish" }).click();
  await expect(page.getByText("Post published")).toBeVisible();
  expect(uploadAttempts).toBe(3);
  await page.unroute("**/api/creator/posts/*/media");

  await page.goto("/");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Clip/ }).click();
  await page.evaluate(() => Object.defineProperty(HTMLMediaElement.prototype, "duration", { configurable: true, get: () => 2 }));
  await page.locator('.clip-composer input[type="file"]').setInputFiles(videoFile);
  await expect(page.getByText(/Ready to publish/)).toBeVisible();
  await page.getByRole("button", { name: "Publish Clip" }).click();
  await expect(page.getByText("Clip published")).toBeVisible();

  const profileResponse = await page.request.get("/api/creator/profile");
  expect(profileResponse.ok()).toBeTruthy();
  const profile = await profileResponse.json() as { id: string };
  const postsResponse = await page.request.get("/api/creator/posts");
  const posts = await postsResponse.json() as Array<{ id: string; content: string; mediaUrl?: string; mediaUrls?: string[] }>;
  const createdImage = posts.find((post) => post.content === imagePost);
  expect(createdImage?.mediaUrl).toBeTruthy();
  expect(createdImage?.mediaUrls).toHaveLength(2);

  await page.goto("/?view=profile");
  await page.getByRole("tab", { name: "Media" }).click();
  await expect(page.locator(".profile-media-grid img").first()).toBeVisible();
  await page.getByRole("tab", { name: "Clips" }).click();
  await page.getByRole("tab", { name: "Saved" }).click();
  await page.getByRole("tab", { name: "Bookmarks" }).click();
  await page.getByRole("tab", { name: "Likes" }).click();

  await page.goto(`/c/${profile.id}/p/${createdImage!.id}`);
  await expect(page.getByRole("heading", { name: imagePost, exact: true })).toBeVisible();
  await expect(page.locator(".post-media img").first()).toBeVisible();
  await expect(page.locator(".post-carousel-count")).toHaveText("1/2");
  await expect(page.locator(".post-media .media-fallback")).toHaveCount(0);
});

test("feed scopes, profile dialogs, interactions, share, and duplicate reporting remain durable", async ({ page }) => {
  test.skip(!seededPassword, "DEV_TEST_ACCOUNT_PASSWORD is required");
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => undefined }, configurable: true });
  });
  await login(page, "maya.chen@whisper.local", seededPassword!);
  await expect(page).toHaveURL(/creator\/inbox/);
  await page.goto("/?view=home");

  await page.getByRole("tab", { name: "For You" }).click();
  await expect(page.locator(".feed-item-shell").first()).toBeVisible();
  await page.getByRole("tab", { name: "Following" }).click();
  await expect(page.getByText("You follow this creator").first()).toBeVisible();

  const initialPost = page.locator("article.post-card").first();
  const postId = await initialPost.getAttribute("data-post-id");
  expect(postId).toBeTruthy();
  const targetPost = page.locator(`article.post-card[data-post-id="${postId}"]`);
  const like = targetPost.getByRole("button", { name: /^(Like|Unlike)$/ });
  const initialLike = await like.getAttribute("aria-label");
  await like.click();
  const toggledLike = initialLike === "Like" ? "Unlike" : "Like";
  await expect(targetPost.getByRole("button", { name: toggledLike })).toBeVisible();
  await page.reload();
  await page.getByRole("tab", { name: "Following" }).click();
  await expect(targetPost.getByRole("button", { name: toggledLike })).toBeVisible();
  await targetPost.getByRole("button", { name: toggledLike }).click();

  const bookmark = targetPost.getByRole("button", { name: /^(Bookmark|Remove Bookmark)$/ });
  const initialBookmark = await bookmark.getAttribute("aria-label");
  await bookmark.click();
  const bookmarkAfter = initialBookmark === "Bookmark" ? "Remove Bookmark" : "Bookmark";
  await page.reload();
  await page.getByRole("tab", { name: "Following" }).click();
  await expect(targetPost.getByRole("button", { name: bookmarkAfter })).toBeVisible();
  await targetPost.getByRole("button", { name: bookmarkAfter }).click();

  const repost = targetPost.getByRole("button", { name: /^(Repost|Undo Repost)$/ });
  const initialRepost = await repost.getAttribute("aria-label");
  await repost.click();
  const repostAfter = initialRepost === "Repost" ? "Undo Repost" : "Repost";
  await page.reload();
  await page.getByRole("tab", { name: "Following" }).click();
  await expect(targetPost.getByRole("button", { name: repostAfter })).toBeVisible();
  await targetPost.getByRole("button", { name: repostAfter }).click();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: "http://localhost:3000" });
  await page.evaluate(() => Object.defineProperty(navigator, "share", { value: undefined, configurable: true }));
  await targetPost.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByText("Post link copied")).toBeVisible();

  const reportablePost = page.locator("article.post-card").filter({ hasNot: page.getByText("Maya Chen", { exact: true }) }).first();
  await reportablePost.getByRole("button", { name: "More post options" }).click();
  await page.getByRole("button", { name: "Report" }).first().click();
  await page.getByLabel("What is happening?").selectOption("HARASSMENT");
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByText("Report received")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Report" }).first().click();
  await page.getByLabel("What is happening?").selectOption("HARASSMENT");
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByText("Report received")).toBeVisible();

  await page.goto("/?view=profile");
  await page.getByRole("button", { name: /Followers/ }).click();
  await expect(page.getByRole("dialog", { name: "Followers" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: /Following/ }).click();
  await expect(page.getByRole("dialog", { name: "Following" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  for (const tab of ["Posts & Public Answers", "Media", "Clips", "Saved"]) {
    await page.getByRole("tab", { name: tab }).click();
  }
});

test("clips and live routes expose designed fallback and summary states", async ({ page }) => {
  test.skip(!seededPassword, "DEV_TEST_ACCOUNT_PASSWORD is required");
  await login(page, "maya.chen@whisper.local", seededPassword!);
  await page.goto("/?view=clips");
  await expect(page.getByRole("heading", { name: "Clips", exact: true })).toBeVisible();
  await expect(page.locator(".short-video-card").first()).toBeVisible();
  const directoryResponse = await page.request.get("/api/creators/search");
  const directory = await directoryResponse.json() as Array<{ creatorId: string }>;
  let clipOwnerId = "";
  let clip: { id: string; title: string; thumbnailUrl?: string } | undefined;
  for (const creator of directory) {
    const clipsResponse = await page.request.get(`/api/creators/${creator.creatorId}/clips`);
    const clips = await clipsResponse.json() as Array<{ id: string; title: string; thumbnailUrl?: string }>;
    const candidate = clips.find((item) => !item.thumbnailUrl) ?? clips[0];
    if (candidate) {
      clipOwnerId = creator.creatorId;
      clip = candidate;
      if (!candidate.thumbnailUrl) break;
    }
  }
  expect(clip).toBeTruthy();
  await page.goto(`/c/${clipOwnerId}`);
  await page.getByRole("tab", { name: "Clips" }).click();
  if (!clip!.thumbnailUrl) await expect(page.locator(".clip-preview-placeholder").first()).toBeVisible();
  await page.goto(`/clips/${clip!.id}`);
  await expect(page.getByRole("heading", { name: clip!.title })).toBeVisible();
  await expect(page.locator("video")).toBeVisible();
  await page.goto("/creator/live");
  await expect(page.getByLabel("Stream title")).toBeVisible();
  await page.goto("/host/streams");
  await expect(page.getByRole("heading", { name: "Stream history" })).toBeVisible();
  const sessionsResponse = await page.request.get("/api/creator/live");
  const sessions = await sessionsResponse.json() as Array<{ id: string; title: string; playbackUrl?: string }>;
  const recorded = sessions.find((session) => session.playbackUrl);
  expect(recorded).toBeTruthy();
  await page.goto(`/live/${recorded!.id}/summary`);
  await expect(page.getByRole("heading", { name: recorded!.title })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Saved recording" })).toBeVisible();
  await expect(page.locator(".summary-playback video")).toBeVisible();
});

test("linked compatibility and creator routes resolve to complete pages", async ({ page }) => {
  test.skip(!seededPassword, "DEV_TEST_ACCOUNT_PASSWORD is required");
  await login(page, "maya.chen@whisper.local", seededPassword!);
  const profile = await (await page.request.get("/api/creator/profile")).json() as { id: string; displayName: string };
  const posts = await (await page.request.get("/api/creator/posts")).json() as Array<{ id: string; title: string }>;
  expect(posts.length).toBeGreaterThan(0);

  await page.goto("/inbox");
  await expect(page).toHaveURL(/\?view=inbox$/);
  await expect(page.getByRole("heading", { name: "Replies", exact: true })).toBeVisible();
  await page.goto("/creator/inbox");
  await expect(page.getByRole("heading", { name: "Reply themes" })).toBeVisible();
  await page.goto("/creator/posts");
  await expect(page.getByRole("heading", { name: "Posts", exact: true })).toBeVisible();
  await page.goto("/creator/stitched");
  await expect(page).toHaveURL(/\?view=profile$/);
  await expect(page.getByRole("heading", { name: "Profile", exact: true })).toBeVisible();
  await page.goto(`/c/${profile.id}`);
  await expect(page.getByRole("heading", { name: profile.displayName, exact: true })).toBeVisible();
  await page.goto(`/c/${profile.id}/p/${posts[0].id}`);
  await expect(page.getByRole("heading", { name: posts[0].title, exact: true })).toBeVisible();
  await page.goto(`/c/${profile.id}/stitched`);
  await expect(page).toHaveURL(new RegExp(`/c/${profile.id}$`));
  await expect(page.getByRole("heading", { name: profile.displayName, exact: true })).toBeVisible();
});
