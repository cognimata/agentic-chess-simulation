import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import type { ModelInfo, Side } from '@agentic-chess/shared';
import { llm } from './client.js';
import { MoveResponseSchema, moveJsonSchema } from './moveSchema.js';
import {
  SYSTEM_PROMPT,
  buildRetryPrompt,
  buildUserPrompt,
} from './prompt.js';

const MAX_ATTEMPTS = 3;

export class IllegalMoveError extends Error {
  constructor(
    message: string,
    public attempts: string[],
  ) {
    super(message);
    this.name = 'IllegalMoveError';
  }
}

export interface ChooseMoveArgs {
  model: ModelInfo;
  fen: string;
  side: Side;
  legalMoves: string[];
  timeRemainingMs: number;
  timeLimitMs: number;
  onDelta?: (delta: string) => void;
}

export interface ChooseMoveResult {
  san: string;
  reasoning: string;
}

export async function chooseMove(
  args: ChooseMoveArgs,
): Promise<ChooseMoveResult> {
  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: buildUserPrompt({
        fen: args.fen,
        side: args.side,
        legalMoves: args.legalMoves,
        timeRemainingMs: args.timeRemainingMs,
        timeLimitMs: args.timeLimitMs,
      }),
    },
  ];

  const attempted: string[] = [];

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const responseFormat =
      args.model.responseFormat === 'json_schema'
        ? ({
            type: 'json_schema' as const,
            json_schema: moveJsonSchema,
          })
        : ({ type: 'json_object' as const });

    const stream = await llm.chat.completions.create({
      model: args.model.id,
      stream: true,
      response_format: responseFormat,
      messages,
    });

    let raw = '';
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      // Some reasoning models (DeepSeek-R1, Qwen3 thinking mode) emit chain-of-thought
      // tokens in reasoning_content before the final JSON content.
      const thinkingDelta = (delta as Record<string, unknown>)?.reasoning_content;
      if (typeof thinkingDelta === 'string' && thinkingDelta) {
        args.onDelta?.(thinkingDelta);
      }
      const contentDelta = delta?.content ?? '';
      if (contentDelta) {
        raw += contentDelta;
        args.onDelta?.(contentDelta);
      }
    }

    const parseResult = parseMoveJson(raw);
    if (!parseResult.ok) {
      messages.push({ role: 'assistant', content: raw });
      messages.push({
        role: 'user',
        content: buildRetryPrompt({
          attemptedSan: '<unparseable>',
          reason: parseResult.reason,
          legalMoves: args.legalMoves,
        }),
      });
      attempted.push(`<parse-error: ${parseResult.reason}>`);
      continue;
    }

    const { san, reasoning } = parseResult.data;
    if (!args.legalMoves.includes(san)) {
      attempted.push(san);
      messages.push({ role: 'assistant', content: raw });
      messages.push({
        role: 'user',
        content: buildRetryPrompt({
          attemptedSan: san,
          reason: 'not in the legal moves list',
          legalMoves: args.legalMoves,
        }),
      });
      continue;
    }

    return { san, reasoning };
  }

  throw new IllegalMoveError(
    `Model ${args.model.id} failed to produce a legal move in ${MAX_ATTEMPTS} attempts.`,
    attempted,
  );
}

function parseMoveJson(
  raw: string,
):
  | { ok: true; data: { san: string; reasoning: string } }
  | { ok: false; reason: string } {
  const trimmed = extractJson(raw);
  if (!trimmed) return { ok: false, reason: 'no JSON object found in response' };
  let json: unknown;
  try {
    json = JSON.parse(trimmed);
  } catch (err) {
    return {
      ok: false,
      reason: `invalid JSON (${err instanceof Error ? err.message : 'unknown'})`,
    };
  }
  const parsed = MoveResponseSchema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      reason: `schema mismatch: ${parsed.error.issues[0]?.message ?? 'unknown'}`,
    };
  }
  return { ok: true, data: parsed.data };
}

function extractJson(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) return trimmed;
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  return trimmed.slice(start, end + 1);
}
