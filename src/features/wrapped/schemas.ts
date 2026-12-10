import { z } from "zod";

export const wrappedPicksSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  entryIds: z
    .array(z.uuid())
    .max(5, "Escolha até 5 jogos")
    .refine((ids) => new Set(ids).size === ids.length, "Jogo repetido no top 5"),
});

export const wrappedCoverSchema = z.enum(["original", "custom"]);

export type WrappedPicksInput = z.input<typeof wrappedPicksSchema>;
