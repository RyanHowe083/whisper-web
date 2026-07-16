import { expect, test } from "@playwright/test";

test("creator privately responds to an identifiable Quiet Live question", async ({ browser, page }) => {
  test.setTimeout(60000);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  await page.goto("/register");
  await page.getByPlaceholder("you@example.com").fill(`quiet-live-creator-${suffix}@example.test`);
  await page.locator('input[type="password"]').fill("WhisperDev123!");
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page).toHaveURL(/\?view=home$/);
  await page.goto("/onboarding/creator");
  await page.getByPlaceholder("Your public name").fill("Quiet Live Creator");
  await page.getByRole("button", { name: "Activate Creator Tools" }).click();
  await expect(page).toHaveURL(/\/creator\/profile$/);
  await page.goto("/creator/live");
  await page.getByLabel("Stream title").fill("Private response verification");
  await page.getByRole("button", { name: "Enter live studio" }).click();
  await expect(page).toHaveURL(/\/live\/[0-9a-f-]+\/studio$/);
  const sessionId = page.url().match(/\/live\/([0-9a-f-]+)\/studio$/)?.[1];
  expect(sessionId).toBeTruthy();

  const audienceContext = await browser.newContext({ baseURL: "http://localhost:3000" });
  const audience = await audienceContext.newPage();
  await audience.goto("/register");
  await audience.getByPlaceholder("you@example.com").fill(`quiet-live-fan-${suffix}@example.test`);
  await audience.locator('input[type="password"]').fill("WhisperDev123!");
  await audience.getByRole("button", { name: "Create Account" }).click();
  await expect(audience).toHaveURL(/\?view=home$/);
  await audience.goto(`/live/${sessionId}`);
  await audience.getByLabel("Ask a private live question").fill("Could you send the resource privately?");
  await audience.getByRole("button", { name: "Send privately" }).click();
  await expect(audience.getByText("Could you send the resource privately?")).toBeVisible();

  await expect(page.getByText("Could you send the resource privately?")).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Respond privately" }).click();
  await page.getByLabel("Private response").fill("Here is the private resource you requested.");
  await page.getByRole("button", { name: "Send privately" }).click();
  await expect(page.getByText("Private response delivered", { exact: false })).toBeVisible();

  await audience.getByRole("button", { name: "Refresh" }).click();
  await expect(audience.getByText("Private response delivered to your inbox")).toBeVisible();
  const messageResponse = await audience.request.get("/api/messages/all");
  expect(messageResponse.ok()).toBeTruthy();
  const messages = await messageResponse.json() as Array<{ message: string }>;
  expect(messages.some((message) => message.message === "Here is the private resource you requested.")).toBeTruthy();
  await audience.goto("/?view=inbox&tab=messages");
  await expect(audience.locator(".message-thread").getByText("Here is the private resource you requested.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "End stream", exact: true }).first().click();
  await page.getByRole("dialog", { name: "End this stream?" }).getByRole("button", { name: "End stream", exact: true }).click();
  await expect(page).toHaveURL(/\/live\/[0-9a-f-]+\/summary$/, { timeout: 30000 });
  await audienceContext.close();
});
