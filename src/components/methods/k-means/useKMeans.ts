/**
 * useKMeans.ts
 *
 * Hook que encapsula el algoritmo K-Means N-dimensional y devuelve
 * el historial completo iteración por iteración.
 *
 * Basado en el algoritmo de /Volumes/Backup/Backup/Development/k-means-algorithm/index.ts
 * adaptado para:
 *  - Trabajar con vectores N-dimensionales (vectores TF-IDF)
 *  - Registrar cada iteración para visualización
 *  - Manejar clusters vacíos (reasignación aleatoria del centroide)
 *  - Usar useMemo para evitar recálculos innecesarios
 *
 * Pasos del algoritmo:
 *  1. Seleccionar k centroides iniciales (aleatorios o provistos)
 *  2. Asignar cada punto al centroide más cercano (distancia Euclidiana)
 *  3. Recalcular centroides como la media de los puntos asignados
 *  4. Repetir 2-3 hasta convergencia o maxIterations
 */

import { useMemo } from "react";
import type { KMeansParams, KMeansResult, IterationRecord, Point } from "./types";

// ── Matemáticas auxiliares ─────────────────────────────────────────────────────

/**
 * Distancia Euclidiana entre dos puntos N-dimensionales.
 * d(a,b) = sqrt( Σ (a_i - b_i)² )
 */
function euclideanDistance(a: Point, b: Point): number {
  return Math.sqrt(a.reduce((sum, _, i) => sum + (a[i] - b[i]) ** 2, 0));
}

/**
 * Compara dos puntos componente a componente.
 * Se usa para detectar convergencia (centroides sin cambio).
 */
function pointsEqual(a: Point, b: Point): boolean {
  return a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-10);
}

/**
 * Calcula el centroide (media) de un conjunto de puntos.
 * Si el cluster está vacío, devuelve undefined (se tratará luego).
 */
function meanCentroid(points: Point[]): Point | undefined {
  if (points.length === 0) return undefined;
  const dims = points[0].length;
  return Array.from({ length: dims }, (_, d) =>
    points.reduce((s, p) => s + p[d], 0) / points.length
  );
}

// ── Inicialización de centroides ───────────────────────────────────────────────

/**
 * Selecciona k puntos aleatorios distintos del dataset como centroides iniciales.
 * Garantiza que no se repitan índices.
 */
function randomCentroids(data: Point[], k: number): Point[] {
  const indices = Array.from({ length: data.length }, (_, i) => i);
  // Fisher-Yates shuffle parcial
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, k).map((i) => [...data[i]]);
}

// ── Asignación de clusters ────────────────────────────────────────────────────

/**
 * Asigna cada punto al índice del centroide más cercano.
 *
 * @returns assignments[i] = índice del centroide más cercano al punto i
 */
function assignClusters(data: Point[], centroids: Point[]): number[] {
  return data.map((point) => {
    let minDist = Infinity;
    let nearest = 0;
    centroids.forEach((centroid, ci) => {
      const d = euclideanDistance(point, centroid);
      if (d < minDist) { minDist = d; nearest = ci; }
    });
    return nearest;
  });
}

/**
 * Calcula la distancia total intra-cluster:
 * suma de dist(punto, centroide asignado) para todos los puntos.
 */
function totalIntraClusterDistance(
  data: Point[],
  assignments: number[],
  centroids: Point[]
): number {
  return data.reduce(
    (sum, point, i) => sum + euclideanDistance(point, centroids[assignments[i]]),
    0
  );
}

// ── Algoritmo principal ───────────────────────────────────────────────────────

/**
 * Ejecuta K-Means y registra cada iteración en `history`.
 *
 * Manejo de clusters vacíos: si un centroide no tiene puntos asignados
 * se reemplaza por un punto aleatorio del dataset para evitar NaN.
 */
function runKMeans(params: KMeansParams): KMeansResult {
  const { data, k, maxIterations = 100, initialCentroids, labels = [] } = params;

  if (data.length === 0) {
    return {
      clusters: [], clusterIndices: [], centroids: [],
      iterations: 0, totalDistance: 0, history: [], assignments: [], labels,
    };
  }

  let centroids: Point[] = initialCentroids
    ? initialCentroids.map((c) => [...c])
    : randomCentroids(data, k);

  const history: IterationRecord[] = [];
  let assignments: number[] = [];
  let iteration = 0;

  while (iteration < maxIterations) {
    iteration++;

    // 1. Asignar puntos a centroides
    assignments = assignClusters(data, centroids);
    const totalDist = totalIntraClusterDistance(data, assignments, centroids);

    // 2. Recalcular centroides
    const newCentroids: Point[] = centroids.map((_, ci) => {
      const clusterPoints = data.filter((_, pi) => assignments[pi] === ci);
      // Si el cluster está vacío, reutilizar el centroide anterior
      return meanCentroid(clusterPoints) ?? [...centroids[ci]];
    });

    // 3. Detectar convergencia
    const converged = centroids.every((c, i) => pointsEqual(c, newCentroids[i]));

    history.push({
      iteration,
      centroids: centroids.map((c) => [...c]),
      assignments: [...assignments],
      totalDistance: totalDist,
      converged,
    });

    centroids = newCentroids;

    if (converged) break;
  }

  // Construir clusters finales con índices originales
  const clusters: Point[][] = Array.from({ length: k }, () => []);
  const clusterIndices: number[][] = Array.from({ length: k }, () => []);
  data.forEach((point, pi) => {
    const ci = assignments[pi];
    clusters[ci].push(point);
    clusterIndices[ci].push(pi);
  });

  const totalDistance = totalIntraClusterDistance(data, assignments, centroids);

  return {
    clusters,
    clusterIndices,
    centroids,
    iterations: iteration,
    totalDistance,
    history,
    assignments,
    labels,
  };
}

// ── Hook público ───────────────────────────────────────────────────────────────

/**
 * Ejecuta K-Means y memoiza el resultado.
 * Solo recalcula cuando cambian los parámetros.
 */
export function useKMeans(params: KMeansParams): KMeansResult {
  return useMemo(() => runKMeans(params), [params]);
}
