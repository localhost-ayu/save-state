import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { signIn, visit } from "./helpers";

test("shows a public profile to signed-out visitors", async ({ page }) => {
  const username = `e2e_${randomUUID().slice(0, 8)}`;
  await signIn(page);

  await visit(page, "/settings/profile");
  await page.getByLabel("Nome de usuário").fill(username);
  await page.getByLabel("Nome de exibição").fill("Jogadora E2E");
  await page.getByLabel("Perfil público").check();
  await page.getByRole("button", { name: "Salvar perfil" }).click();
  await expect(page.getByText("Perfil salvo.")).toBeVisible();

  await page.context().clearCookies();
  await page.goto(`/u/${username}`);
  await expect(page.getByRole("heading", { level: 1, name: "Jogadora E2E" })).toBeVisible();
});
