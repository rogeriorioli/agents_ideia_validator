import { z } from 'zod';

export const runBrainstormSchema = z.object({
  ideiaDoUsuario: z.string().min(3, 'A ideia deve ter pelo menos 3 caracteres'),
});

export type RunBrainstormDto = z.infer<typeof runBrainstormSchema>;
