import { z } from 'zod';

export const MoveResponseSchema = z.object({
  san: z.string().min(2).max(10),
  reasoning: z.string().min(1).max(800),
});

export type MoveResponse = z.infer<typeof MoveResponseSchema>;

export const moveJsonSchema = {
  name: 'chess_move',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['san', 'reasoning'],
    properties: {
      san: {
        type: 'string',
        description:
          'Chosen move in standard algebraic notation, e.g. "e4", "Nf3", "O-O", "exd5", "Qxh7#". Must match one of the legal moves provided exactly.',
      },
      reasoning: {
        type: 'string',
        description: '1-3 sentences explaining why this move was chosen.',
      },
    },
  },
} as const;
