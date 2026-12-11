import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

const MAIL_URL = process.env.SUPABASE_MAIL_URL ?? "http://127.0.0.1:54324";

async function latestEmailHtml(email: string): Promise<string | undefined> {
  const search = await fetch(`${MAIL_URL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
  const [latest] = (await search.json()).messages;
  if (!latest) return undefined;
  const message = await fetch(`${MAIL_URL}/api/v1/message/${latest.ID}`);
  return (await message.json()).HTML;
}

async function magicLink(email: string) {
  let link: string | undefined;
  await expect
    .poll(
      async () => {
        const html = await latestEmailHtml(email);
        link = html?.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/)?.[1].replaceAll("&amp;", "&");
        return link;
      },
      { timeout: 15_000 },
    )
    .toBeTruthy();
  return link!;
}

export async function visit(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

export function uniqueName(prefix: string) {
  return `${prefix} ${randomUUID().slice(0, 8)}`;
}

export async function signIn(page: Page) {
  const email = `e2e-${randomUUID()}@example.com`;
  await visit(page, "/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Receber link de acesso" }).click();
  await expect(page.getByText(`Enviamos um link e um código de acesso para ${email}.`)).toBeVisible();

  await page.goto(await magicLink(email));
  await expect(page).toHaveURL(/\/library$/);
  await page.waitForLoadState("networkidle");
}

export async function addManualGame(page: Page, title: string) {
  await page.getByLabel("Buscar jogo na IGDB").fill(title);
  await page.getByRole("button", { name: "Cadastrar manualmente" }).click();
  await expect(page.getByText("Adicionado manualmente ao backlog.")).toBeVisible();
}
