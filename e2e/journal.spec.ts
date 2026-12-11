import { expect, test } from "@playwright/test";
import { addManualGame, signIn, uniqueName } from "./helpers";

test("tracks a manual game from backlog to review and journal", { tag: "@mobile" }, async ({ page }) => {
  const title = uniqueName("Jogo E2E");
  await signIn(page);
  await addManualGame(page, title);

  await page.getByRole("heading", { name: title }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  await page.getByRole("button", { name: "Jogando", exact: true }).click();
  await expect(page.getByText("em andamento")).toBeVisible();

  const finished = page.getByRole("button", { name: "Finalizado", exact: true });
  await finished.click();
  await expect(finished).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("em andamento")).toHaveCount(0);

  await page.getByPlaceholder("O que você achou do jogo?").fill("Valeu cada hora.");
  await page.getByRole("button", { name: "Salvar review" }).click();
  await expect(page.getByText("Review salva.")).toBeVisible();

  await page.getByPlaceholder("Título (opcional)").fill("Zerei");
  await page.getByPlaceholder("Onde parei, o que senti, o que aconteceu…").fill("Chefe final na primeira tentativa.");
  await page.getByRole("button", { name: "Registrar" }).click();
  await expect(page.getByRole("heading", { level: 3, name: "Zerei" })).toBeVisible();

  await page.reload();
  await expect(page.getByPlaceholder("O que você achou do jogo?")).toHaveValue("Valeu cada hora.");
  await expect(page.getByText("Chefe final na primeira tentativa.")).toBeVisible();
});
