import type { CSSProperties } from 'react'

/* ═══════════════════════════════════════════════════════
   App X — Shared Style Primitives
   Reusable CSS-in-JS objects for consistent styling.
   ═══════════════════════════════════════════════════════ */

/* ── Page Container ── */
export const pageContainer: CSSProperties = {
  minHeight: '100vh',
  padding: '16px 20px',
  paddingBottom: 100,
  maxWidth: 480,
  margin: '0 auto',
  position: 'relative',
  animation: 'pageFadeIn 0.35s ease-out',
}

/* ── Cards ── */
export const cardStyle: CSSProperties = {
  background: '#0C0C0C',
  border: '1px solid #1A1A1A',
  borderRadius: 14,
  padding: 16,
}

export const cardStyleHover: CSSProperties = {
  ...cardStyle,
  cursor: 'pointer',
  transition: 'border-color 0.15s ease, background 0.15s ease',
}

/* ── Section Label ── */
export const sectionLabel: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  fontWeight: 600,
  color: '#555',
  letterSpacing: 1.5,
  textTransform: 'uppercase',
  marginBottom: 12,
}

/* ── Buttons ── */
export const buttonPrimary: CSSProperties = {
  width: '100%',
  padding: '14px 0',
  borderRadius: 12,
  border: 'none',
  background: '#22C55E',
  color: '#000000',
  fontFamily: 'var(--font-mono)',
  fontSize: 14,
  fontWeight: 700,
  cursor: 'pointer',
  textAlign: 'center',
  transition: 'transform 0.1s ease, opacity 0.1s ease',
}

export const buttonSecondary: CSSProperties = {
  width: '100%',
  padding: '14px 0',
  borderRadius: 12,
  border: '1px solid #1A1A1A',
  background: 'transparent',
  color: '#888888',
  fontFamily: 'var(--font-mono)',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  textAlign: 'center',
  transition: 'transform 0.1s ease, border-color 0.15s ease',
}

export const buttonGhost: CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#888',
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  cursor: 'pointer',
  padding: '8px 12px',
  borderRadius: 8,
  transition: 'color 0.15s ease',
}

export const buttonDanger: CSSProperties = {
  ...buttonPrimary,
  background: '#E5383B',
  color: '#FFFFFF',
}

/* ── Back Button ── */
export const backButton: CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#fff',
  fontSize: 22,
  cursor: 'pointer',
  padding: 4,
  transition: 'opacity 0.15s',
}

/* ── Inputs ── */
export const inputStyle: CSSProperties = {
  width: '100%',
  padding: '12px 14px',
  background: '#0C0C0C',
  border: '1px solid #1A1A1A',
  borderRadius: 10,
  fontFamily: 'var(--font-mono)',
  fontSize: 14,
  color: '#FFFFFF',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s ease',
}

/* ── Pills / Tags ── */
export const pillStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '6px 14px',
  borderRadius: 20,
  border: '1px solid #1A1A1A',
  background: 'transparent',
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  fontWeight: 600,
  color: '#888',
  cursor: 'pointer',
  transition: 'all 0.15s ease',
}

export const pillStyleActive: CSSProperties = {
  ...pillStyle,
  background: '#FFFFFF',
  color: '#000000',
  borderColor: '#FFFFFF',
}

/* ── Header ── */
export const pageHeader: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  marginBottom: 24,
}

export const pageTitle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 14,
  fontWeight: 700,
  letterSpacing: 2,
  textTransform: 'uppercase',
}

/* ── Metric Text Styles ── */
export const metricLarge: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 28,
  fontWeight: 800,
  color: '#FFFFFF',
  letterSpacing: -1,
}

export const metricLabel: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  fontWeight: 600,
  color: '#555',
  letterSpacing: 1,
  textTransform: 'uppercase',
}

/* ── Row / List Item ── */
export const listRow: CSSProperties = {
  padding: '14px 0',
  borderBottom: '1px solid #111',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  cursor: 'pointer',
}

/* ── Divider ── */
export const divider: CSSProperties = {
  height: 1,
  background: '#1A1A1A',
  margin: '16px 0',
  border: 'none',
}
