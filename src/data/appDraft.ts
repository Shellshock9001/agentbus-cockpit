// A draft is untrusted agent output. Recognize an entire JSON reply, never
// extract an arbitrary object from explanatory prose. The server validates it.
export interface AppDraft {
  text: string;
  session: string;
  turn: string;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function recognizeAppDraft(reply: string): string | null {
  const trimmed = reply.trim();
  const fence = /^```json\s*\n([\s\S]*?)\n```$/i.exec(trimmed);
  const text = fence ? fence[1] : trimmed;
  try {
    const value: unknown = JSON.parse(text);
    if (!record(value) || typeof value.name !== 'string' ||
        typeof value.description !== 'string' || !record(value.inputs) ||
        !record(value.run) || (value.run.kind !== 'api' && value.run.kind !== 'app')) return null;
    return text;
  } catch {
    return null;
  }
}

export function appDraftPrompt(goal: string): string {
  return [
    'Draft an AgentBus custom app definition for the goal below.',
    'Inspect the actual registered tools, API routes and app workflow format first. Use only supported operations and fields.',
    'Return exactly one JSON object with name, description, where, inputs and run. Use the documented where value and the existing api or app run format.',
    'Do not register, execute or modify anything; only propose the definition. If the goal cannot be supported, explain why instead of inventing an operation.',
    'Goal: ' + goal.trim(),
  ].join('\n\n');
}
