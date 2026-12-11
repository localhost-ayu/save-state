import { expect, test } from "@playwright/test";
import { addManualGame, signIn, uniqueName, visit } from "./helpers";

test("moves a game between kanban columns", async ({ page }) => {
  const title = uniqueName("Jogo E2E");
  await signIn(page);
  await addManualGame(page, title);

  await visit(page, "/board");
  const backlog = page.getByRole("region", { name: "Backlog", exact: true });
  const playing = page.getByRole("region", { name: "Jogando", exact: true });

  await backlog.locator("li", { hasText: title }).hover({ position: { x: 20, y: 20 } });
  await page.mouse.down();
  const target = await playing.boundingBox();
  expect(target).not.toBeNull();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(playing.locator("li", { hasText: title })).toBeVisible();

  await page.reload();
  await expect(playing.locator("li", { hasText: title })).toBeVisible();
  await expect(backlog.locator("li", { hasText: title })).toHaveCount(0);
});
