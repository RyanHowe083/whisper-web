import { expect, test } from "@playwright/test";

test("new creator session can enter the live studio", async ({ page }) => {
  const email = `live-auth-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
  await page.goto("/register");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.locator('input[type="password"]').fill("WhisperDev123!");
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page).toHaveURL(/\?view=home$/);

  await page.goto("/onboarding/creator");
  await page.getByPlaceholder("Your public name").fill("New Live Creator");
  await page.getByRole("button", { name: "Activate Creator Tools" }).click();
  await expect(page).toHaveURL(/\/creator\/profile$/);

  await page.goto("/creator/live");
  await page.getByLabel("Stream title").fill("First authenticated live");
  await page.getByRole("button", { name: "Enter live studio" }).click();
  await expect(page).toHaveURL(/\/live\/[0-9a-f-]+\/studio$/);
  await expect(page.getByText("Authentication required")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "End stream" })).toBeVisible();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "End stream", exact: true }).first().click();
  await page.getByRole("dialog", { name: "End this stream?" }).getByRole("button", { name: "End stream", exact: true }).click();
  await expect(page).toHaveURL(/\/live\/[0-9a-f-]+\/summary$/, { timeout: 30000 });
});

test("stale creator UI state returns to sign in before live setup", async ({ page, context }) => {
  await context.addCookies([{ name: "whisper_session", value: "expired-session", url: "http://localhost:3000", httpOnly: true, sameSite: "Strict" }]);
  await page.addInitScript(() => {
    localStorage.setItem("whisper_auth_user_id", "00000000-0000-0000-0000-000000000001");
    localStorage.setItem("whisper_auth_creator_id", "00000000-0000-0000-0000-000000000002");
    localStorage.setItem("whisper_auth_role", "CREATOR");
  });
  await page.goto("/creator/live");
  await expect(page).toHaveURL(/\/login\?reason=session-required&returnTo=\/creator\/live$/);
  await expect(page.getByText("Sign in to use your creator tools and go live.")).toBeVisible();
  await expect(page.getByText("Authentication required")).toHaveCount(0);
});
