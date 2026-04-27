import 'dotenv/config';
import { z } from 'zod';

const EnvSchema = z.object({
  OLLAMA_API_KEY: z.string().min(1, 'OLLAMA_API_KEY is required'),
  BACKEND_PORT: z
    .string()
    .default('3000')
    .transform((s) => parseInt(s, 10)),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
