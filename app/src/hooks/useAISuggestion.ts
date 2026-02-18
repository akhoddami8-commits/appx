import { useState, useEffect, useRef } from 'react'
import { chatCompletion, isAIAvailable } from '../services/ai'

/* ═══════════════════════════════════════════════════════
   useAISuggestion — shared hook for AI suggestion cards
   
   Usage:
     const { text, loading } = useAISuggestion({
       screen: 'strength-dashboard',
       context: 'Recovery: 78%, Last workout: Upper Push 2 days ago...',
       fallback: 'Consider reducing volume by 1 set.',
     })
   ═══════════════════════════════════════════════════════ */

interface UseAISuggestionProps {
  /** Screen identifier for prompt tuning */
  screen: string
  /** Context string with relevant user data */
  context: string
  /** Fallback text when AI is unavailable */
  fallback: string
  /** Whether to run the AI call (default true) */
  enabled?: boolean
}

const SYSTEM_PROMPTS: Record<string, string> = {
  'workout-preview': 'You are a strength coach inside a fitness app. Based on the user\'s recovery and planned workout, give ONE specific, actionable suggestion in 1-2 sentences. Be direct. Reference specific exercises or sets.',
  'strength-dashboard': 'You are a strength training coach. Based on the user\'s current program state and recovery, suggest what they should focus on today in 1-2 sentences. Be specific about exercises, sets, or intensity.',
  'run-dashboard': 'You are a running coach. Based on the user\'s weekly plan and recovery, suggest today\'s run in 1-2 sentences. Include distance, pace zone, or effort level.',
  'cycle-dashboard': 'You are a cycling coach. Based on the user\'s training plan and recovery, suggest today\'s ride in 1-2 sentences. Include distance, power zone, or effort level.',
  'swim-dashboard': 'You are a swim coach. Based on the user\'s weekly plan and recovery, suggest today\'s swim in 1-2 sentences. Include distance, stroke focus, or drill.',
  'endurance-dashboard': 'You are an endurance sport coach. Based on the user\'s recovery and recent activity, suggest today\'s session in 1-2 sentences.',
  'discipline-landing': 'You are a fitness coach. Based on the user\'s recovery and training history, suggest the best session for today in 1-2 sentences.',
  'fuel': 'You are a sports nutritionist inside a fitness app. Based on the user\'s nutrition data, sleep, and training, give ONE specific insight in 1-2 sentences. Be data-driven and actionable.',
  'plate-calculator': 'You are a strength coach. Based on the user\'s last session performance, suggest the next weight progression in 1 sentence. Be specific about the weight.',
  'default': 'You are a concise fitness coach. Give a 1-2 sentence suggestion based on the provided data. Be specific and actionable.',
}

/** Cache AI results so navigating away and back doesn't re-call */
const resultCache = new Map<string, string>()

export function useAISuggestion({ screen, context, fallback, enabled = true }: UseAISuggestionProps) {
  const cacheKey = `${screen}:${context.slice(0, 100)}`
  const cached = resultCache.get(cacheKey)

  const [text, setText] = useState<string>(cached || fallback)
  const [loading, setLoading] = useState(!cached && isAIAvailable() && enabled)
  const calledRef = useRef(false)

  useEffect(() => {
    if (!enabled || !isAIAvailable() || calledRef.current || cached) return
    calledRef.current = true
    setLoading(true)

    const systemPrompt = SYSTEM_PROMPTS[screen] || SYSTEM_PROMPTS['default']

    chatCompletion(systemPrompt, context, { maxTokens: 150, temperature: 0.7 })
      .then(result => {
        if (result) {
          setText(result)
          resultCache.set(cacheKey, result)
        }
      })
      .finally(() => setLoading(false))
  }, [screen, context, enabled, cached, cacheKey])

  return { text, loading }
}
