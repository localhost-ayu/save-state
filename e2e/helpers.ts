import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

const MAIL_URL = process.env.SUPABASE_MAIL_URL ?? "http://127.0.0.1:54324";

async function getJson(path: string) {
  const response = await fetch(`${MAIL_URL}${path}`);
  return response.ok ? response.json() : undefined;
}

// Supabase CLI ships Mailpit in newer releases and Inbucket in older ones.
async function latestEmailHtml(email: string): Promise<string | undefined> {
  const mailpit = await getJson(`/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
  if (mailpit) {
    const [latest] = mailpit.messages;
    return latest && (await getJson(`/api/v1/message/${latest.ID}`)).HTML;
  }

  const mailbox = email.split("@")[0];
  const messages = (await getJson(`/api/v1/mailbox/${mailbox}`)) ?? [];
  const latest = messages.at(-1);
  return latest && (await getJson(`/api/v1/mailbox/${mailbox}/${latest.id}`)).body.html;
}

async function magicLink(email: string) {
  let link: string | undefined;
  await expect
    .poll(async () => {
      const html = await latestEmailHtml(email);
      link = html?.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/)?.[1].replaceAll("&amp;", "&");
      return link;
    })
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
  await expect(page.getByText("Enviamos um link de acesso para o seu e-mail.")).toBeVisible();

  await page.goto(await magicLink(email));
  await expect(page).toHaveURL(/\/library$/);
  await page.waitForLoadState("networkidle");
}

export async function addManualGame(page: Page, title: string) {
  await page.getByLabel("Buscar jogo na IGDB").fill(title);
  await page.getByRole("button", { name: "Cadastrar manualmente" }).click();
  await expect(page.getByText("Adicionado manualmente ao backlog.")).toBeVisible();
}
