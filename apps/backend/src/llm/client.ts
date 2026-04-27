import OpenAI from 'openai';
import { env } from '../env.js';

export const llm = new OpenAI({
  baseURL: 'https://ollama.com/v1',
  apiKey: env.OLLAMA_API_KEY,
});
