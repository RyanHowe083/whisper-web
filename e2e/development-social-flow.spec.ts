import { expect, test } from "@playwright/test";

const password = process.env.DEV_TEST_ACCOUNT_PASSWORD;

test("development account can use scoped feeds, profile dialogs, Top 8, and server logout", async ({ page }) => {
  test.skip(!password, "DEV_TEST_ACCOUNT_PASSWORD is required");

  await page.goto("/login");
  await page.getByLabel("Email").fill("maya.chen@whisper.local");
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL(/view=inbox/);

  await page.getByRole("button", { name: "Home" }).first().click();
  await page.getByRole("tab", { name: "Following" }).click();
  await expect(page.getByText("A persisted post for testing Following and For You feeds.")).toBeVisible();
  await page.getByRole("tab", { name: "For You" }).click();
  await expect(page.getByText("A persisted recommendation from an unfollowed creator.")).toBeVisible();

  await page.getByRole("button", { name: "Profile" }).first().click();
  await expect(page.getByRole("heading", { name: "Top 8" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Kairos/ })).toBeVisible();
  await page.locator(".profile-stats").getByRole("button", { name: /Following/ }).click();
  await expect(page.getByRole("dialog", { name: "Following" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Following" }).getByRole("button", { name: /Kairos avatar Kairos/ })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  const privateResponse = await page.request.get("/api/creator/profile");
  expect(privateResponse.status()).toBe(401);
});
