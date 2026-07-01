/**
 * types.tsx
 *
 * Interfaces del módulo Naive Bayes Multinomial.
 *
 * El algoritmo opera sobre lemas preprocesados (salida del pipeline TF-IDF)
 * y clasifica documentos como "ham" o "spam".
 */

/** Las dos clases posibles del clasificador */
export type NBClass = "ham" | "spam";

/** Parámetros de entrada del algoritmo */
export interface NaiveBayesParams {
  /**
   * Lemas preprocesados por documento (string[][]).
   * Índice i = array de lemas del documento i.
   */
  lemmasPerDoc: string[][];
  /**
   * Etiqueta real de cada documento ("ham" | "spam").
   * Índice i corresponde a lemmasPerDoc[i].
   */
  labels: string[];
  /**
   * Suavizado de Laplace (α).
   * Evita probabilidades 0 para términos no vistos.
   * Por defecto: 1.0
   */
  alpha?: number;
}

/** Resultado del entrenamiento del modelo */
export interface NBModel {
  /** Vocabulario completo (lemas únicos del corpus de entrenamiento) */
  vocabulary: string[];
  /** Log-probabilidad a priori por clase: { ham: log P(ham), spam: log P(spam) } */
  logPrior: Record<NBClass, number>;
  /**
   * Log-verosimilitud por clase y término:
   * logLikelihood[clase][término] = log P(término | clase)
   */
  logLikelihood: Record<NBClass, Record<string, number>>;
  /** Número de documentos por clase */
  classCounts: Record<NBClass, number>;
  /** Total de tokens por clase (para el denominador de P(t|c)) */
  tokenCounts: Record<NBClass, number>;
  /** Número de documentos de entrenamiento */
  totalDocs: number;
}

/** Resultado de clasificar un documento */
export interface NBPrediction {
  /** Índice del documento en el array de entrada */
  index: number;
  /** Lemas del documento */
  lemmas: string[];
  /** Clase predicha por el modelo */
  predicted: NBClass;
  /** Clase real (etiqueta ground truth) */
  actual: NBClass;
  /** ¿El modelo acertó? */
  correct: boolean;
  /** Log-score de cada clase */
  scores: Record<NBClass, number>;
  /** Probabilidad normalizada de cada clase (softmax de los log-scores) */
  probabilities: Record<NBClass, number>;
  /** Términos del documento que más aportaron al score de spam */
  topSpamTokens: Array<{ term: string; logLikelihood: number }>;
  /** Términos del documento que más aportaron al score de ham */
  topHamTokens: Array<{ term: string; logLikelihood: number }>;
}

/** Matriz de confusión */
export interface ConfusionMatrix {
  TP: number; // spam predicho correctamente
  TN: number; // ham predicho correctamente
  FP: number; // ham predicho como spam
  FN: number; // spam predicho como ham
}

/** Métricas de evaluación del clasificador */
export interface NBMetrics {
  confusionMatrix: ConfusionMatrix;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  specificity: number;
}

/** Resultado completo del proceso NB (modelo + predicciones + métricas) */
export interface NaiveBayesResult {
  model: NBModel;
  predictions: NBPrediction[];
  metrics: NBMetrics;
}
