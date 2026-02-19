import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders, corsResponse } from '../_shared/cors.ts'
import { getServiceClient, getUserIdFromAuth } from '../_shared/supabase.ts'

const RATE_LIMIT_PER_HOUR = 20
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
const GROQ_MODEL = 'llama-3.3-70b-versatile'
const GROQ_VISION_MODEL = 'llama-3.2-90b-vision-preview'
const ANTHROPIC_MODEL = 'claude-sonnet-4-20250514'

serve(async (req) => {
  if (req.method === 'OPTIONS') return corsResponse()

  try {
    const userId = getUserIdFromAuth(req)
    if (!userId) {
      return jsonResponse({ error: 'Unauthorized' }, 401)
    }

    const supabase = getServiceClient()

    // Rate limit: 20 requests per user per hour
    const hourBucket = new Date().toISOString().slice(0, 13).replace('T', '-')
    const { data: existing } = await supabase
      .from('ai_rate_limits')
      .select('request_count')
      .eq('user_id', userId)
      .eq('hour_bucket', hourBucket)
      .single()

    if (existing && existing.request_count >= RATE_LIMIT_PER_HOUR) {
      return jsonResponse(
        { error: 'Rate limit exceeded. Max 20 AI requests per hour.' },
        429
      )
    }

    const newCount = (existing?.request_count ?? 0) + 1
    if (existing) {
      await supabase.from('ai_rate_limits')
        .update({ request_count: newCount })
        .eq('user_id', userId)
        .eq('hour_bucket', hourBucket)
    } else {
      await supabase.from('ai_rate_limits')
        .insert({ user_id: userId, hour_bucket: hourBucket, request_count: newCount })
    }

    const body = await req.json() as {
      type: 'chat' | 'vision' | 'json'
      system?: string
      messages?: Array<{ role: string; content: unknown }>
      imageDataUrl?: string
      prompt?: string
      options?: { maxTokens?: number; temperature?: number; model?: string; json?: boolean }
    }

    const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY')
    const groqKey = Deno.env.get('GROQ_API_KEY')

    const hasAnthropic = anthropicKey && anthropicKey !== 'sk-ant-your-key-here'
    const hasGroq = groqKey && groqKey !== 'gsk_your-key-here'

    if (!hasAnthropic && !hasGroq) {
      return jsonResponse({ error: 'AI not configured. Set ANTHROPIC_API_KEY or GROQ_API_KEY in Supabase Edge Function secrets.' }, 503)
    }

    const opts = body.options ?? {}
    const maxTokens = opts.maxTokens ?? 200
    const temperature = opts.temperature ?? 0.7

    let messages = body.messages ?? []
    if (body.type === 'vision' && body.imageDataUrl && body.prompt) {
      const match = body.imageDataUrl.match(/^data:(image\/\w+);base64,(.+)$/)
      if (match) {
        messages = hasAnthropic
          ? [{
              role: 'user',
              content: [
                { type: 'image', source: { type: 'base64', media_type: match[1], data: match[2] } },
                { type: 'text', text: body.prompt },
              ],
            }]
          : [{
              role: 'user',
              content: [
                { type: 'image_url', image_url: { url: body.imageDataUrl } },
                { type: 'text', text: body.prompt },
              ],
            }]
      } else {
        messages = [{ role: 'user', content: body.prompt }]
      }
    }

    let text = ''

    if (hasAnthropic) {
      text = await anthropicFetch(
        anthropicKey!,
        body.system ?? '',
        messages,
        { maxTokens, temperature }
      )
    } else if (hasGroq) {
      const model = body.type === 'vision' ? GROQ_VISION_MODEL : (opts.model ?? GROQ_MODEL)
      text = await groqFetch(groqKey!, body.system ?? '', messages, {
        maxTokens,
        temperature,
        model,
        json: body.type === 'json',
      })
    }

    if (!text) {
      return jsonResponse({ error: 'AI request failed' }, 500)
    }

    return jsonResponse({ text })
  } catch (err) {
    console.error('ai-proxy error:', err)
    return jsonResponse({ error: (err as Error).message }, 500)
  }
})

async function groqFetch(
  apiKey: string,
  system: string,
  messages: Array<{ role: string; content: unknown }>,
  opts: { maxTokens: number; temperature: number; model: string; json?: boolean }
): Promise<string> {
  const msgs = system.trim()
    ? [{ role: 'system' as const, content: system }, ...messages]
    : messages

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: opts.model,
      max_tokens: opts.maxTokens,
      temperature: opts.temperature,
      messages: msgs,
      ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    console.warn('[ai-proxy/Groq]', res.status, errText)
    return ''
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content?.trim() ?? ''
}

async function anthropicFetch(
  apiKey: string,
  system: string,
  messages: Array<{ role: string; content: unknown }>,
  opts: { maxTokens: number; temperature: number }
): Promise<string> {
  const res = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: opts.maxTokens,
      temperature: opts.temperature,
      system,
      messages,
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    console.warn('[ai-proxy/Anthropic]', res.status, errText)
    return ''
  }

  const data = await res.json()
  const textBlock = data.content?.find((b: { type: string }) => b.type === 'text')
  return textBlock?.text?.trim() ?? ''
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
