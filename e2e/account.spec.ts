import { expect, test } from "@playwright/test";
import { signIn, visit } from "./helpers";

test("deletes the account and signs out", async ({ page }) => {
  await signIn(page);

  await visit(page, "/settings/profile");
  const username = await page.getByLabel("Nome de usuário").inputValue();
  await page.getByRole("button", { name: "Excluir minha conta" }).click();

  const dialog = page.getByRole("dialog", { name: "Excluir conta" });
  await dialog.getByLabel(/Para confirmar, digite/).fill(username);
  await dialog.getByRole("button", { name: "Excluir para sempre" }).click();
  await expect(page).toHaveURL(/localhost:3000\/$/);

  await page.goto("/library");
  await expect(page).toHaveURL(/\/login\?next=%2Flibrary$/);
});

test.fixme("exports the account data", async () => {});
