/**
 * index.ts — punto de entrada público del módulo K-Means.
 */

export { default as KMeansVisualizer } from "./KMeansVisualizer";
export { useKMeans } from "./useKMeans.ts";
export type { KMeansVisualizerProps } from "./KMeansVisualizer";
export type { KMeansParams, KMeansResult, IterationRecord, Point } from "./types";
