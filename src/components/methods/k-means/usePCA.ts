/**
 * usePCA.ts
 *
 * Proyección PCA a 2 componentes principales sin dependencias externas.
 *
 * Algoritmo:
 *  1. Centrar los datos (restar la media de cada dimensión)
 *  2. Calcular la matriz de covarianza (D×D)
 *  3. Extraer los 2 eigenvectores dominantes con el método de la potencia
 *     (Power Iteration + deflación de Hotelling)
 *  4. Proyectar cada punto al subespacio 2D: [PC1, PC2]
 *
 * Para vectores TF-IDF de alta dimensión este enfoque es suficiente
 * porque las dos primeras componentes capturan la mayor parte de la varianza.
 *
 * Notas:
 *  - La ortogonalización entre PC1 y PC2 se hace con deflación de Hotelling:
 *    se resta la contribución del primer vector antes de iterar el segundo.
 *  - Se usa `useMemo` para no recalcular si los datos no cambian.
 */

import { useMemo } from "react";
import type { Point } from "./types";

// ── Álgebra lineal auxiliar ────────────────────────────────────────────────────

/** Producto punto entre dos vectores */
function dot(a: number[], b: number[]): number {
  return a.reduce((s, v, i) => s + v * b[i], 0);
}

/** Norma Euclidiana de un vector */
function norm(v: number[]): number {
  return Math.sqrt(dot(v, v));
}

/** Normaliza un vector a norma 1 */
function normalize(v: number[]): number[] {
  const n = norm(v);
  return n === 0 ? v : v.map((x) => x / n);
}

/** Multiplica una matriz (rows × cols) por un vector (cols) */
function matVec(M: number[][], v: number[]): number[] {
  return M.map((row) => dot(row, v));
}

/**
 * Power Iteration: encuentra el eigenvector dominante de una matriz simétrica.
 * Converge en ~50 iteraciones para matrices de correlación típicas de TF-IDF.
 *
 * @param M         Matriz simétrica (D×D)
 * @param iterations Número de pasos de la iteración
 */
function powerIteration(M: number[][], iterations = 50): number[] {
  const D = M.length;
  // Inicializar con vector aleatorio para evitar alineación accidental
  let v = Array.from({ length: D }, () => Math.random());
  v = normalize(v);

  for (let i = 0; i < iterations; i++) {
    v = normalize(matVec(M, v));
  }
  return v;
}

/**
 * Deflación de Hotelling: elimina la componente del eigenvector `ev`
 * de la matriz `M`, permitiendo encontrar el siguiente eigenvector.
 *
 * M' = M - λ · (ev ⊗ ev)
 * donde λ = ev^T · M · ev  (eigenvalor asociado a ev)
 */
function deflate(M: number[][], ev: number[]): number[][] {
  const lambda = dot(ev, matVec(M, ev));
  return M.map((row, i) =>
    row.map((val, j) => val - lambda * ev[i] * ev[j])
  );
}

// ── Cálculo de la matriz de covarianza ─────────────────────────────────────────

/**
 * Centra los datos restando la media de cada dimensión.
 * Devuelve el dataset centrado y el vector de medias.
 */
function centerData(data: Point[]): { centered: Point[]; mean: number[] } {
  const D = data[0].length;
  const N = data.length;

  const mean = Array.from({ length: D }, (_, d) =>
    data.reduce((s, p) => s + p[d], 0) / N
  );

  const centered = data.map((p) => p.map((v, d) => v - mean[d]));
  return { centered, mean };
}

/**
 * Calcula la matriz de covarianza (D×D) de los datos centrados.
 * Cov[i][j] = (1/N) · Σ x_i · x_j
 */
function covarianceMatrix(centered: Point[]): number[][] {
  const D = centered[0].length;
  const N = centered.length;

  const cov: number[][] = Array.from({ length: D }, () =>
    new Array(D).fill(0)
  );

  for (const p of centered) {
    for (let i = 0; i < D; i++) {
      for (let j = i; j < D; j++) {
        cov[i][j] += (p[i] * p[j]) / N;
        cov[j][i] = cov[i][j]; // simétrica
      }
    }
  }
  return cov;
}

// ── Punto proyectado 2D ────────────────────────────────────────────────────────

/** Coordenadas 2D de un punto proyectado sobre PC1 y PC2 */
export interface PCAPoint {
  /** Coordenada en la primera componente principal */
  pc1: number;
  /** Coordenada en la segunda componente principal */
  pc2: number;
  /** Índice original del punto en el dataset */
  index: number;
}

/** Resultado del hook usePCA */
export interface PCAResult {
  /** Proyecciones 2D de los N puntos del dataset */
  points: PCAPoint[];
  /** Proyecciones 2D de los centroides */
  centroids: PCAPoint[];
  /** Varianza explicada por cada componente [PC1 %, PC2 %] */
  explainedVariance: [number, number];
}

// ── Hook público ───────────────────────────────────────────────────────────────

/**
 * Proyecta los puntos del dataset y los centroides a 2D via PCA.
 *
 * @param data       Puntos N-dimensionales del dataset
 * @param centroids  Centroides del K-Means (mismo espacio que `data`)
 */
export function usePCA(data: Point[], centroids: Point[]): PCAResult {
  return useMemo(() => {
    // Datos insuficientes o 1D: devolver proyección trivial
    if (data.length < 2 || data[0].length < 2) {
      const trivial = (pts: Point[], base: number): PCAPoint[] =>
        pts.map((p, i) => ({ pc1: p[0] ?? 0, pc2: p[1] ?? base + i, index: i }));
      return {
        points: trivial(data, 0),
        centroids: trivial(centroids, 100),
        explainedVariance: [100, 0],
      };
    }

    // 1. Centrar dataset (solo los puntos, no los centroides todavía)
    const { centered, mean } = centerData(data);

    // 2. Matriz de covarianza
    const cov = covarianceMatrix(centered);

    // 3. Extraer PC1 y PC2 con Power Iteration + deflación
    const pc1 = powerIteration(cov);
    const cov2 = deflate(cov, pc1);
    const pc2 = powerIteration(cov2);

    // 4. Varianza explicada (eigenvalores aproximados)
    const lambda1 = dot(pc1, matVec(cov, pc1));
    const lambda2 = dot(pc2, matVec(cov, pc2));
    const totalVar = cov.reduce((s, row) => s + row[row.indexOf(Math.max(...row))], 0);
    const safeTotal = totalVar > 0 ? totalVar : 1;
    const explainedVariance: [number, number] = [
      Math.round((lambda1 / safeTotal) * 100),
      Math.round((lambda2 / safeTotal) * 100),
    ];

    // 5. Proyectar puntos del dataset
    const points: PCAPoint[] = centered.map((p, i) => ({
      pc1: dot(p, pc1),
      pc2: dot(p, pc2),
      index: i,
    }));

    // 6. Proyectar centroides (centrarlos con la misma media del dataset)
    const centroidPoints: PCAPoint[] = centroids.map((c, i) => {
      const centered_c = c.map((v, d) => v - mean[d]);
      return { pc1: dot(centered_c, pc1), pc2: dot(centered_c, pc2), index: i };
    });

    return { points, centroids: centroidPoints, explainedVariance };
  }, [data, centroids]);
}
