/* ═══════════════════════════════════════════════════════
   App X — Central AI Service

   All AI requests go through the Supabase Edge Function
   "ai-proxy" which holds API keys server-side. No keys
   are exposed in the frontend bundle.

   Rate limit: 20 requests per user per hour (enforced in edge function).
   ═══════════════════════════════════════════════════════ */

import { supabase } from './supabase'

/** Check if AI is available (Supabase configured — edge function holds keys) */
export function isAIAvailable(): boolean {
  return supabase !== null
}

/** Which provider is active (server decides; we show generic label) */
export function getAIProvider(): string {
  return isAIAvailable() ? 'AI (via proxy)' : 'None'
}

async function invokeAIProxy(body: {
  type: 'chat' | 'vision' | 'json'
  system?: string
  messages: Array<{ role: string; content: unknown }>
  options?: { maxTokens?: number; temperature?: number; model?: string; json?: boolean }
}): Promise<string> {
  if (!supabase) return ''

  const { data, error } = await supabase.functions.invoke('ai-proxy', { body })

  if (error) {
    console.warn('[AI] ai-proxy error:', error.message)
    return ''
  }

  if (data?.error) {
    if (data.error.includes('Rate limit')) console.warn('[AI]', data.error)
    else if (data.error.includes('Unauthorized')) console.warn('[AI] Sign in to use AI')
    return ''
  }

  return (data?.text ?? '').trim()
}

/* ═══════════════════════════════════════════════════════
   Public API — same interface as before
   ═══════════════════════════════════════════════════════ */

/* ── Chat Completion ── */
export async function chatCompletion(
  system: string,
  user: string,
  options?: { model?: string; maxTokens?: number; temperature?: number },
): Promise<string> {
  if (!isAIAvailable()) return ''

  try {
    return await invokeAIProxy({
      type: 'chat',
      system,
      messages: [{ role: 'user', content: user }],
      options: { maxTokens: options?.maxTokens, temperature: options?.temperature },
    })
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
  if (!isAIAvailable()) return ''

  try {
    return await invokeAIProxy({
      type: 'vision',
      imageDataUrl: base64DataUrl,
      prompt,
      messages: [{ role: 'user', content: prompt }],
      options: { maxTokens: 300, temperature: 0.3, model: 'vision' },
    } as any)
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
  if (!isAIAvailable()) return fallback

  try {
    const text = await invokeAIProxy({
      type: 'json',
      system: system + '\n\nRespond ONLY with valid JSON. No markdown, no code fences.',
      messages: [{ role: 'user', content: user }],
      options: {
        maxTokens: options?.maxTokens ?? 500,
        temperature: options?.temperature ?? 0.3,
        json: true,
      },
    })

    if (!text) return fallback

    const cleaned = text.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '').trim()
    return JSON.parse(cleaned) as T
  } catch (err) {
    console.warn('[AI] chatJSON failed:', err)
    return fallback
  }
}
