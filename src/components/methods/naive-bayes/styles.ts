/**
 * styles.ts
 *
 * Tokens de diseño para el módulo Naive Bayes.
 * Sigue el mismo patrón que tf-idf, differential-evolution y k-means.
 */

import type { CSSProperties } from "react";

// ── Colores semánticos ─────────────────────────────────────────────────────────
export const COLOR_HAM       = "#52c41a";   // verde  — clase ham
export const COLOR_SPAM      = "#ff4d4f";   // rojo   — clase spam
export const COLOR_PRIMARY   = "#1677ff";   // azul   — neutro / primario
export const COLOR_WARNING   = "#faad14";   // naranja
export const COLOR_CORRECT   = "#52c41a";   // verde  — predicción correcta
export const COLOR_WRONG     = "#ff4d4f";   // rojo   — predicción incorrecta
export const COLOR_SECONDARY = "#6B7280";

// ── Colores de probabilidad (gradiente ham → spam) ─────────────────────────────
export const COLOR_HIGH_PROB  = "#52c41a";  // probabilidad alta (≥ 0.75)
export const COLOR_MED_PROB   = "#faad14";  // probabilidad media
export const COLOR_LOW_PROB   = "#ff4d4f";  // probabilidad baja (< 0.4)

// ── Layout ─────────────────────────────────────────────────────────────────────

export const rootContainer: CSSProperties = {
  fontFamily: "'IBM Plex Mono', 'Fira Code', monospace",
  maxWidth: 1100,
  margin: "0 auto",
  padding: "1.5rem 1rem",
};

export const headerBlock: CSSProperties = {
  marginBottom: "1.5rem",
};

// ── Celdas numéricas ───────────────────────────────────────────────────────────

export const numericCell: CSSProperties = {
  fontVariantNumeric: "tabular-nums",
  fontSize: 12,
  textAlign: "right",
};

// ── Helpers dinámicos ──────────────────────────────────────────────────────────

/**
 * Color de la barra de probabilidad de spam.
 * Verde cuando la proba de spam es baja (mensaje ham), rojo cuando es alta.
 */
export function spamProbColor(prob: number): string {
  if (prob >= 0.65) return COLOR_SPAM;
  if (prob >= 0.4)  return COLOR_WARNING;
  return COLOR_HAM;
}

/**
 * Color del texto según si la predicción fue correcta.
 */
export function predictionColor(correct: boolean): string {
  return correct ? COLOR_CORRECT : COLOR_WRONG;
}
