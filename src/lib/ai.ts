import { getPersona, type PersonaId } from './personas';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  at: number;
};

const MODEL = 'gemini-2.5-flash';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export type AskOptions = {
  apiKey: string;
  persona: PersonaId;
  userName: string;
  assistantName: string;
  memories: string[];
  history: ChatMessage[];
  message: string;
};

/** Sends the conversation to Gemini with the chosen persona and returns the reply text. */
export async function askMyra(opts: AskOptions): Promise<string> {
  const persona = getPersona(opts.persona);
  const memoryBlock =
    opts.memories.length > 0
      ? `Things you remember about the user:\n- ${opts.memories.join('\n- ')}`
      : 'You have no saved memories about the user yet.';

  const system = [
    `Your name is ${opts.assistantName || 'Myra'}. The user's name is ${opts.userName || 'friend'}.`,
    persona.prompt,
    memoryBlock,
    'Keep replies short enough to be read aloud (2-4 sentences) unless the user asks for detail.',
  ].join('\n\n');

  const contents = [
    ...opts.history.slice(-12).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    })),
    { role: 'user', parts: [{ text: opts.message }] },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(`${ENDPOINT}?key=${encodeURIComponent(opts.apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { temperature: 0.9, maxOutputTokens: 400 },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      if (res.status === 400 || res.status === 403) {
        throw new Error('API key rejected. Check your Gemini key in Settings.');
      }
      if (res.status === 429) {
        throw new Error('Rate limit reached. Wait a moment and try again.');
      }
      throw new Error(`Request failed (${res.status}). ${body.slice(0, 120)}`);
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
    if (!text) throw new Error('Empty reply from the model. Try again.');
    return text;
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error('Request timed out. Check your connection and try again.');
    }
    throw e instanceof Error ? e : new Error('Something went wrong.');
  } finally {
    clearTimeout(timer);
  }
}
