import { expect, test } from "@playwright/test";

const password = process.env.DEV_TEST_ACCOUNT_PASSWORD;

test("development account can use scoped feeds, profile dialogs, Top 8, and server logout", async ({ page }) => {
  test.skip(!password, "DEV_TEST_ACCOUNT_PASSWORD is required");

  await page.goto("/login");
  await page.getByLabel("Email").fill("maya.chen@whisper.local");
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL(/creator\/inbox/);

  await page.goto("/home");
  await page.getByRole("tab", { name: "Following" }).click();
  await expect(page.getByText("You follow this creator").first()).toBeVisible();
  await page.getByRole("tab", { name: "Topics" }).click();
  await expect(page.getByText("You follow this topic").first()).toBeVisible();
  await page.getByRole("tab", { name: "For You" }).click();
  await page.getByRole("button", { name: "Why am I seeing this?" }).first().click();
  await expect(page.getByRole("dialog", { name: "Recommendation details" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Feed controls" }).click();
  await expect(page.getByRole("dialog", { name: "Feed controls" })).toBeVisible();
  await expect(page.getByText("Topic tuning")).toBeVisible();
  await page.getByRole("button", { name: "Close feed controls" }).click();

  await page.getByRole("button", { name: "Profile" }).first().click();
  await expect(page.getByRole("heading", { name: "Top 8" })).toBeVisible();
  await page.getByRole("button", { name: "Manage Top 8" }).click();
  const topEightDialog = page.getByRole("dialog", { name: "Manage Top 8" });
  await expect(topEightDialog).toBeVisible();
  await expect(topEightDialog.getByText("Selected supporters")).toBeVisible();
  const selectedRows = topEightDialog.locator(".top-eight-edit-row");
  let candidate = topEightDialog.locator(".top-eight-candidates > button:not([disabled])").first();
  if (await candidate.count() === 0) {
    await selectedRows.last().getByRole("button", { name: /Remove/ }).click();
    candidate = topEightDialog.locator(".top-eight-candidates > button:not([disabled])").first();
  }
  const selectedCount = await selectedRows.count();
  await expect(candidate).toBeVisible();
  await expect(candidate).toBeEnabled();
  await candidate.click();
  await expect(selectedRows).toHaveCount(selectedCount + 1);
  const firstName = await selectedRows.first().locator("strong").innerText();
  await selectedRows.first().getByRole("button", { name: `Move ${firstName} down` }).click();
  await topEightDialog.getByRole("button", { name: "Save Top 8" }).click();
  await expect(topEightDialog).toBeHidden();
  await page.getByRole("button", { name: "Manage Top 8" }).click();
  const reopenedTopEight = page.getByRole("dialog", { name: "Manage Top 8" });
  await expect(reopenedTopEight.locator(".top-eight-edit-row").first().locator("strong")).not.toHaveText(firstName);
  page.once("dialog", (dialog) => dialog.accept());
  await reopenedTopEight.getByRole("button", { name: "Rotate unlocked now" }).click();
  await expect(reopenedTopEight).toBeHidden();
  await page.getByRole("button", { name: "Manage Top 8" }).click();
  await expect(page.getByRole("dialog", { name: "Manage Top 8" }).getByText(/Last rotated/)).toBeVisible();
  await page.getByRole("button", { name: "Close Top 8 manager" }).click();
  await page.locator(".profile-stats").getByRole("button", { name: /Following/ }).click();
  await expect(page.getByRole("dialog", { name: "Following" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Following" }).getByRole("button", { name: /Kairos avatar Kairos/ })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  const publicAnswers = await (await page.request.get("/api/stitches")).json() as Array<{ id: string }>;
  expect(publicAnswers.length).toBeGreaterThan(0);
  await page.goto(`/public-answers/${publicAnswers[0].id}`);
  await expect(page.getByText("Was this answer helpful?")).toBeVisible();
  await page.getByRole("button", { name: /Helpful/ }).click();
  await expect(page.getByRole("button", { name: /Helpful/ })).toHaveAttribute("aria-pressed", "true");

  await page.goto("/creator/inbox");
  await expect(page.getByRole("heading", { name: "Reply themes" })).toBeVisible();
  await expect(page.locator(".signal-cluster").first()).toBeVisible();
  await page.getByLabel("Search Replies").fill("practical next step");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.locator(".signal-cluster").first()).toBeVisible();
  await page.locator(".signal-cluster").first().getByRole("checkbox").check();
  await page.locator(".signal-bulk-bar").getByRole("button", { name: "Mark reviewed" }).click();
  await expect(page.locator(".signal-cluster").first().getByText("Reviewed", { exact: true })).toBeVisible();

  await page.goto("/");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  const privateResponse = await page.request.get("/api/creator/profile");
  expect(privateResponse.status()).toBe(401);
});
