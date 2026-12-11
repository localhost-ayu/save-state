import { z } from "zod";

export const MAX_MATCHES = 1000;

export const retroAccountSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Informe seu usuário do RetroAchievements")
    .max(64, "Usuário do RetroAchievements muito longo"),
});

export const confirmRetroMatchesSchema = z
  .array(z.object({ raGameId: z.number().int().positive(), entryId: z.uuid().nullable() }))
  .min(1, "Escolha ao menos um jogo")
  .max(MAX_MATCHES, `Confirme no máximo ${MAX_MATCHES} jogos por vez`)
  .refine((matches) => new Set(matches.map(({ raGameId }) => raGameId)).size === matches.length, {
    message: "Cada jogo do RetroAchievements aparece uma vez só",
  })
  .refine(
    (matches) => {
      const entryIds = matches.flatMap(({ entryId }) => entryId ?? []);
      return new Set(entryIds).size === entryIds.length;
    },
    { message: "Cada jogo da biblioteca pode ser ligado a um jogo do RetroAchievements só" },
  );

export type RetroAccountInput = z.input<typeof retroAccountSchema>;
export type ConfirmRetroMatchesInput = z.input<typeof confirmRetroMatchesSchema>;
