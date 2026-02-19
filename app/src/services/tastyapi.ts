/**
 * TastyAPI — AI-powered food image analysis with USDA-backed nutrition data.
 * https://tastyapi.com
 *
 * Provides two endpoints:
 *  - /analyze-image  (photo → nutrition)
 *  - /analyze-food   (food name → nutrition)
 */

const TASTY_API_KEY = import.meta.env.VITE_TASTY_API_KEY as string | undefined
const TASTY_BASE_URL = 'https://tastyapi.com'

export function isTastyAPIAvailable(): boolean {
  return !!TASTY_API_KEY && TASTY_API_KEY !== 'your-tasty-api-key'
}

export interface TastyNutrients {
  calories: { amount: number; unit: string }
  protein: { amount: number; unit: string }
  carbohydrates: { amount: number; unit: string }
  fat: { amount: number; unit: string }
}

export interface TastyAnalysis {
  foodName: string
  servingSize: { amount: number; unit: string }
  nutrients: TastyNutrients
  allergens: { contains: string[]; mayContain: string[] }
  celiacCrossContaminationRisk: string
  histamineIntoleranceRisk: string
  dietaryInfo: { isVegetarian: boolean; isVegan: boolean; isGlutenFree: boolean }
}

export interface TastyResponse {
  analysis: TastyAnalysis
}

function base64ToBlob(dataUrl: string): Blob {
  const match = dataUrl.match(/^data:(.*?);base64,(.+)$/)
  if (!match) throw new Error('Invalid data URL')
  const byteString = atob(match[2])
  const mimeType = match[1]
  const ab = new ArrayBuffer(byteString.length)
  const ia = new Uint8Array(ab)
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i)
  }
  return new Blob([ab], { type: mimeType })
}

export async function analyzeImageWithTasty(base64DataUrl: string): Promise<TastyResponse | null> {
  if (!isTastyAPIAvailable()) return null

  try {
    const blob = base64ToBlob(base64DataUrl)
    const formData = new FormData()
    formData.append('image', blob, 'food.jpg')

    const res = await fetch(`${TASTY_BASE_URL}/analyze-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TASTY_API_KEY}` },
      body: formData,
    })

    if (!res.ok) {
      console.warn(`[TastyAPI] analyze-image failed: ${res.status}`)
      return null
    }

    return (await res.json()) as TastyResponse
  } catch (err) {
    console.warn('[TastyAPI] analyze-image error:', err)
    return null
  }
}

export async function analyzeFoodByName(foodName: string): Promise<TastyResponse | null> {
  if (!isTastyAPIAvailable()) return null

  try {
    const res = await fetch(`${TASTY_BASE_URL}/analyze-food`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TASTY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ foodName }),
    })

    if (!res.ok) {
      console.warn(`[TastyAPI] analyze-food failed: ${res.status}`)
      return null
    }

    return (await res.json()) as TastyResponse
  } catch (err) {
    console.warn('[TastyAPI] analyze-food error:', err)
    return null
  }
}
