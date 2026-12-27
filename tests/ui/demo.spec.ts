import { expect, test } from "@playwright/test";

test("the home page sample receives an enquiry without sending it anywhere", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", request => { if (request.method() !== "GET") sent.push(request.url()); });
  await page.goto("/", { waitUntil: "networkidle" });
  const inbox = page.getByRole("list", { name: "Sample inbox" });
  await expect(inbox.getByRole("listitem")).toHaveCount(2);
  await page.getByLabel("Your name").fill("Nina Patel");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(inbox.getByRole("listitem").first()).toContainText("Nina Patel");
  await page.getByLabel("Who takes care of Nina?").selectOption("Alex");
  await expect(inbox.getByRole("listitem").first()).toContainText("Alex");
  expect(sent.filter(url => !url.includes("__nextjs"))).toEqual([]);
});

test("the demo has dates of this week, keeps changes and can be reset", async ({ page }) => {
  await page.goto("/demo", { waitUntil: "networkidle" });
  const pages = page.getByRole("navigation", { name: "Demo navigation" });
  await pages.getByRole("button", { name: "Follow-ups" }).click();
  await expect(page.getByRole("region", { name: "Overdue" }).locator(".entry")).toHaveCount(1);
  const next = await page.getByLabel("Follow-up for Priya Shah").inputValue();
  expect(Math.abs(new Date(next).getTime() - Date.now()) / 86400_000).toBeLessThan(3);

  await pages.getByRole("button", { name: "Inbox" }).click();
  await page.getByRole("button", { name: "Olivia Chen" }).click();
  await page.getByRole("dialog", { name: "Olivia Chen" }).getByLabel("Status", { exact: true }).selectOption("WON");
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("radio", { name: "Pipeline" }).click();
  await expect(page.getByRole("region", { name: "Won" })).toContainText("Olivia Chen");
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByRole("region", { name: "New" })).toContainText("Olivia Chen");
});
