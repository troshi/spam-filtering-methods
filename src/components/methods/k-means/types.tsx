/**
 * types.tsx
 *
 * Interfaces del módulo K-Means.
 *
 * El algoritmo trabaja con vectores N-dimensionales (number[]) que
 * en la práctica son los vectores TF-IDF de los documentos.
 */

/** Un punto en el espacio N-dimensional */
export type Point = number[];

/** Parámetros de entrada del algoritmo K-Means */
export interface KMeansParams {
  /** Conjunto de puntos a clusterizar */
  data: Point[];
  /** Número de clusters */
  k: number;
  /** Número máximo de iteraciones (evita bucles infinitos) */
  maxIterations?: number;
  /** Centroides iniciales opcionales; si se omiten se eligen aleatoriamente */
  initialCentroids?: Point[];
  /** Etiquetas originales de cada punto (p.ej. "ham" | "spam") */
  labels?: string[];
}

/** Snapshot de una iteración del algoritmo */
export interface IterationRecord {
  /** Número de iteración (1-indexed) */
  iteration: number;
  /** Centroides al inicio de esta iteración */
  centroids: Point[];
  /** Asignación de cluster de cada punto: assignments[i] = índice de cluster */
  assignments: number[];
  /** Distancia total intra-cluster (suma de distancias punto → centroide) */
  totalDistance: number;
  /** ¿Los centroides cambiaron respecto a la iteración anterior? */
  converged: boolean;
}

/** Resultado final del algoritmo K-Means */
export interface KMeansResult {
  /** Clusters finales: clusters[k] = array de puntos */
  clusters: Point[][];
  /** Índices originales de los puntos en cada cluster */
  clusterIndices: number[][];
  /** Centroides finales */
  centroids: Point[];
  /** Número de iteraciones hasta convergencia */
  iterations: number;
  /** Distancia total intra-cluster final */
  totalDistance: number;
  /** Historial completo de iteraciones */
  history: IterationRecord[];
  /** Asignación final de cada punto a su cluster */
  assignments: number[];
  /** Etiquetas originales de los puntos (pasadas desde KMeansParams) */
  labels: string[];
}
