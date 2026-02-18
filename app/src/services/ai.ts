/* ═══════════════════════════════════════════════════════
   App X — Central AI Service
   
   Supports two providers:
   1. Groq (free) — default, uses Llama 3.3 70B
   2. Anthropic Claude Sonnet — premium, drop in key to activate
   
   Priority: Anthropic key → Groq key → AI disabled
   All functions return fallback values on failure.
   ═══════════════════════════════════════════════════════ */

const ANTHROPIC_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined
const GROQ_KEY = import.meta.env.VITE_GROQ_API_KEY as string | undefined

const hasAnthropic = ANTHROPIC_KEY && ANTHROPIC_KEY !== 'sk-ant-your-key-here'
const hasGroq = GROQ_KEY && GROQ_KEY !== 'gsk_your-key-here'

type Provider = 'anthropic' | 'groq' | 'none'
const activeProvider: Provider = hasAnthropic ? 'anthropic' : hasGroq ? 'groq' : 'none'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
const GROQ_MODEL = 'llama-3.3-70b-versatile'
const ANTHROPIC_MODEL = 'claude-sonnet-4-20250514'

/** Check if AI is available */
export function isAIAvailable(): boolean {
  return activeProvider !== 'none'
}

/** Which provider is active (for debug / display) */
export function getAIProvider(): string {
  if (activeProvider === 'anthropic') return 'Claude Sonnet'
  if (activeProvider === 'groq') return 'Llama 3.3 (Groq)'
  return 'None'
}

/* ═══ Groq (OpenAI-compatible) ═══ */
async function groqFetch(messages: Array<{ role: string; content: any }>, opts: {
  maxTokens?: number; temperature?: number; json?: boolean
} = {}): Promise<string> {
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      max_tokens: opts.maxTokens ?? 200,
      temperature: opts.temperature ?? 0.7,
      messages,
      ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    console.warn(`[AI/Groq] ${res.status}:`, errText)
    return ''
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content?.trim() ?? ''
}

/* ═══ Anthropic ═══ */
async function anthropicFetch(
  system: string,
  messages: Array<{ role: string; content: any }>,
  opts: { maxTokens?: number; temperature?: number } = {},
): Promise<string> {
  const res = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_KEY!,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: opts.maxTokens ?? 200,
      temperature: opts.temperature ?? 0.7,
      system,
      messages,
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    console.warn(`[AI/Anthropic] ${res.status}:`, errText)
    return ''
  }

  const data = await res.json()
  const textBlock = data.content?.find((b: any) => b.type === 'text')
  return textBlock?.text?.trim() ?? ''
}

/* ═══════════════════════════════════════════════════════
   Public API — same interface regardless of provider
   ═══════════════════════════════════════════════════════ */

/* ── Chat Completion ── */
export async function chatCompletion(
  system: string,
  user: string,
  options?: { model?: string; maxTokens?: number; temperature?: number },
): Promise<string> {
  if (activeProvider === 'none') return ''

  try {
    if (activeProvider === 'anthropic') {
      return await anthropicFetch(system, [{ role: 'user', content: user }], {
        maxTokens: options?.maxTokens,
        temperature: options?.temperature,
      })
    }
    // Groq
    return await groqFetch([
      { role: 'system', content: system },
      { role: 'user', content: user },
    ], { maxTokens: options?.maxTokens, temperature: options?.temperature })
  } catch (err) {
    console.warn('[AI] chatCompletion failed:', err)
    return ''
  }
}

/* ── Vision / Image Analysis ── */
export async function analyzeImageAI(
  base64DataUrl: string,
  prompt: string,
): Promise<string> {
  if (activeProvider === 'none') return ''

  try {
    if (activeProvider === 'anthropic') {
      const match = base64DataUrl.match(/^data:(image\/\w+);base64,(.+)$/)
      if (!match) return ''
      return await anthropicFetch('', [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: match[1], data: match[2] } },
          { type: 'text', text: prompt },
        ],
      }], { maxTokens: 300, temperature: 0.3 })
    }

    // Groq — Llama doesn't support vision, so fall back to text description
    return await groqFetch([
      { role: 'system', content: 'You are a fitness equipment and exercise identifier. The user will describe what they see. Suggest the most likely exercise name.' },
      { role: 'user', content: `I took a photo of gym equipment. Based on common gym exercises, suggest 3 likely exercises. ${prompt}` },
    ], { maxTokens: 200, temperature: 0.5 })
  } catch (err) {
    console.warn('[AI] analyzeImage failed:', err)
    return ''
  }
}

/* ── Structured JSON Output ── */
export async function chatJSON<T>(
  system: string,
  user: string,
  fallback: T,
  options?: { model?: string; maxTokens?: number; temperature?: number },
): Promise<T> {
  if (activeProvider === 'none') return fallback

  try {
    let text = ''

    if (activeProvider === 'anthropic') {
      text = await anthropicFetch(
        system + '\n\nRespond ONLY with valid JSON. No markdown, no code fences.',
        [{ role: 'user', content: user }],
        { maxTokens: options?.maxTokens ?? 500, temperature: options?.temperature ?? 0.3 },
      )
    } else {
      // Groq supports json_object response format
      text = await groqFetch([
        { role: 'system', content: system + '\n\nRespond ONLY with valid JSON.' },
        { role: 'user', content: user },
      ], { maxTokens: options?.maxTokens ?? 500, temperature: options?.temperature ?? 0.3, json: true })
    }

    if (!text) return fallback

    // Strip any markdown code fences just in case
    const cleaned = text.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '').trim()
    return JSON.parse(cleaned) as T
  } catch (err) {
    console.warn('[AI] chatJSON failed:', err)
    return fallback
  }
}
