import { expect, test } from "@playwright/test";

const password = process.env.DEV_TEST_ACCOUNT_PASSWORD;

test("creator records, publishes, replays, and clips a real live stream", async ({ page }) => {
  test.skip(!password, "DEV_TEST_ACCOUNT_PASSWORD is required");

  await page.goto("/login");
  await page.getByLabel("Email").fill("maya.chen@whisper.local");
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL(/creator\/inbox/);

  await page.goto("/creator/live");
  await expect(page.getByText("Devices ready")).toBeVisible();
  await page.getByLabel("Stream title").fill(`Recording verification ${Date.now()}`);
  await page.getByRole("button", { name: "Enter live studio" }).click();
  await expect(page).toHaveURL(/\/live\/.+\/studio/);
  await page.getByRole("tab", { name: "Activity" }).click();
  await expect(page.getByText("Protected recording started")).toBeVisible();
  await page.waitForTimeout(2500);

  await page.getByRole("button", { name: "End stream", exact: true }).first().click();
  const dialog = page.getByRole("dialog", { name: "End this stream?" });
  await dialog.getByRole("button", { name: "End stream", exact: true }).click();
  await expect(page).toHaveURL(/\/live\/.+\/summary/, { timeout: 30000 });
  await expect(page.getByRole("heading", { name: "Saved recording" })).toBeVisible();
  await expect(page.locator(".summary-playback video")).toHaveAttribute("src", /\/api\/live\/.+\/recording/);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Saved recording" })).toBeVisible();
  await page.getByRole("button", { name: "Save as post" }).click();
  await expect(page.getByRole("link", { name: "View post" })).toBeVisible();
  await page.getByRole("link", { name: "Open clips" }).click();
  await expect(page).toHaveURL(/\/clips\?source=live/);

  await page.getByRole("button", { name: "Replay Clip" }).click();
  await page.getByLabel("Title").fill("Verified live moment");
  await page.getByLabel("Start in seconds").fill("0");
  await page.getByLabel("End in seconds").fill("1");
  await page.getByRole("button", { name: "Create clip" }).click();
  const createdClip = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Verified live moment" }) });
  await expect(createdClip).toBeVisible();
  await createdClip.getByRole("link").click();
  await expect(page).toHaveURL(/\/clips\/.+/);
  await expect(page.locator("video")).toHaveAttribute("src", /\/api\/live\/.+\/recording#t=0,1/);
});
