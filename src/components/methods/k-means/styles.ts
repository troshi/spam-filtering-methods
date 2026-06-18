/**
 * styles.ts
 *
 * Tokens de diseño para el módulo K-Means.
 * Sigue el mismo patrón que tf-idf/styles.ts y differential-evolution/styles.ts:
 * colores semánticos de Ant Design 6, sin estilos inline en los componentes.
 */

import type { CSSProperties } from "react";

// ── Paleta de clusters ─────────────────────────────────────────────────────────
// Hasta 8 clusters con colores distinguibles. Se usan los colores del sistema
// antd extendidos con algunos colores de la paleta de 16 colores de antd.

export const CLUSTER_COLORS: string[] = [
  "#1677ff", // azul    — cluster 0
  "#ff4d4f", // rojo    — cluster 1
  "#52c41a", // verde   — cluster 2
  "#faad14", // naranja — cluster 3
  "#722ed1", // púrpura — cluster 4
  "#13c2c2", // cyan    — cluster 5
  "#eb2f96", // magenta — cluster 6
  "#fa8c16", // gold    — cluster 7
];

export const CLUSTER_BG: string[] = [
  "#e6f4ff", "#fff1f0", "#f6ffed", "#fffbe6",
  "#f9f0ff", "#e6fffb", "#fff0f6", "#fff7e6",
];

export const CLUSTER_BORDER: string[] = [
  "#91caff", "#ffa39e", "#b7eb8f", "#ffe58f",
  "#d3adf7", "#87e8de", "#ffadd2", "#ffd591",
];

// ── Colores semánticos ─────────────────────────────────────────────────────────
export const COLOR_HAM       = "#52c41a";   // verde  — mensajes legítimos
export const COLOR_SPAM      = "#ff4d4f";   // rojo   — mensajes spam
export const COLOR_NEUTRAL   = "#1677ff";   // azul   — neutro / centroide
export const COLOR_CONVERGED = "#52c41a";   // verde  — convergencia alcanzada
export const COLOR_SECONDARY = "#6B7280";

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

// ── Celdas de vector (centroide / punto) ───────────────────────────────────────

export const vectorCell: CSSProperties = {
  fontVariantNumeric: "tabular-nums",
  fontSize: 11,
  textAlign: "right",
};

// ── ScoreBar ───────────────────────────────────────────────────────────────────

export const scoreBarWrapper: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  minWidth: 180,
};

export const scoreBarValue: CSSProperties = {
  fontSize: 12,
  fontVariantNumeric: "tabular-nums",
  minWidth: 52,
  textAlign: "right",
  color: COLOR_SECONDARY,
};

export const scoreBarProgress: CSSProperties = {
  flex: 1,
  margin: 0,
};

// ── Helpers dinámicos ──────────────────────────────────────────────────────────

/**
 * Devuelve el color del borde de una Card según el índice de cluster.
 */
export function clusterCardStyle(k: number): CSSProperties {
  return { borderColor: CLUSTER_BORDER[k % CLUSTER_BORDER.length] };
}

/**
 * Devuelve el estilo del header de una Card de cluster.
 */
export function clusterCardHeaderStyle(k: number): CSSProperties {
  return {
    background: CLUSTER_BG[k % CLUSTER_BG.length],
    borderColor: CLUSTER_BORDER[k % CLUSTER_BORDER.length],
  };
}

/**
 * Devuelve el color del texto del título de cluster.
 */
export function clusterTitleStyle(k: number): CSSProperties {
  return { color: CLUSTER_COLORS[k % CLUSTER_COLORS.length] };
}

/**
 * Calcula el color de la barra de distancia total.
 * Verde cuando es baja (buen clustering), rojo cuando es alta.
 */
export function distanceBarColor(value: number, max: number): string {
  if (max === 0) return COLOR_NEUTRAL;
  const ratio = value / max;
  if (ratio < 0.33) return COLOR_CONVERGED;
  if (ratio < 0.66) return "#faad14";
  return COLOR_SPAM;
}
