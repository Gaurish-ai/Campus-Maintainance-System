export type GeminiChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';

export function getGeminiApiKey() {
  return process.env.GEMINI_API_KEY || '';
}

export async function createGeminiCompletion({
  messages,
  temperature = 0.4,
  maxTokens = 700,
  timeoutMs = 20000,
}: {
  messages: GeminiChatMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}) {
  const apiKey = getGeminiApiKey();

  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY environment variable.');
  }

  const systemInstruction = messages.find((message) => message.role === 'system');
  const contents = messages
    .filter((message) => message.role !== 'system')
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }));

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        ...(systemInstruction && {
          systemInstruction: { parts: [{ text: systemInstruction.content }] },
        }),
        contents,
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data?.error?.message || `Gemini request failed with status ${response.status}`
    );
  }

  const reply = data?.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text || '')
    .join('')
    .trim();

  if (!reply) {
    throw new Error('Gemini returned an empty chat response.');
  }

  return reply;
}
