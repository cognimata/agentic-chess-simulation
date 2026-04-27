import type { ModelInfo } from '@agentic-chess/shared';

export const MODELS: ModelInfo[] = [
  { id: 'gpt-oss:120b', label: 'gpt-oss 120B', responseFormat: 'json_schema' },
  { id: 'gpt-oss:20b', label: 'gpt-oss 20B', responseFormat: 'json_schema' },
  { id: 'qwen3-coder:480b', label: 'Qwen3 Coder 480B', responseFormat: 'json_schema' },
  { id: 'deepseek-v3.1:671b', label: 'DeepSeek V3.1 671B', responseFormat: 'json_schema' },
  { id: 'glm-4.6:cloud', label: 'GLM 4.6', responseFormat: 'json_schema' },
];

export function findModel(id: string): ModelInfo | undefined {
  return MODELS.find((m) => m.id === id);
}
