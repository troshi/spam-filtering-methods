/**
 * SpamContext.tsx
 *
 * Contexto global que comparte los datos calculados por el módulo TF-IDF
 * con el resto de la aplicación (en particular, la Evolución Diferencial).
 *
 * Flujo de datos:
 *   TFIDFVisualizer
 *     → calcula tfidfMatrix (documentos × términos)
 *     → publica la matriz en SpamContext vía SpamProvider
 *
 *   DifferentialEvolutionVisualizer
 *     → consume SpamContext
 *     → usa tfidfMatrix como initialPopulation del algoritmo DE
 *
 * La matriz se publica como `number[][]` donde cada fila es el vector
 * TF-IDF de un documento sobre el vocabulario completo.
 * Si el contexto aún no tiene datos (TF-IDF no ha calculado nada),
 * `tfidfMatrix` es `null` y el consumidor debe usar un fallback.
 */

import { createContext, useContext, useState, type ReactNode } from "react";

// ── Tipos ──────────────────────────────────────────────────────────────────────

export interface SpamContextValue {
  /**
   * Matriz TF-IDF de la página actual de TFIDFVisualizer.
   * Filas = documentos, columnas = términos del vocabulario (orden alfabético).
   * `null` mientras el módulo TF-IDF no haya ejecutado ningún cálculo.
   */
  tfidfMatrix: number[][] | null;

  /**
   * Términos del vocabulario en el mismo orden que las columnas de tfidfMatrix.
   * Útil para etiquetar las dimensiones del vector en el visualizador DE.
   */
  vocabulary: string[];

  /**
   * Actualiza la matriz publicada por TFIDFVisualizer.
   * Solo debe llamarse desde ese componente.
   */
  setTfidfMatrix: (matrix: number[][], vocabulary: string[]) => void;
}

// ── Contexto ───────────────────────────────────────────────────────────────────

const SpamContext = createContext<SpamContextValue>({
  tfidfMatrix: null,
  vocabulary: [],
  setTfidfMatrix: () => {},
});

// ── Provider ───────────────────────────────────────────────────────────────────

interface SpamProviderProps {
  children: ReactNode;
}

/**
 * Provee el SpamContext a toda la subárbol.
 * Debe colocarse por encima tanto de TFIDFVisualizer como de
 * DifferentialEvolutionVisualizer en el árbol de componentes.
 */
export function SpamProvider({ children }: SpamProviderProps) {
  const [tfidfMatrix, setMatrix] = useState<number[][] | null>(null);
  const [vocabulary, setVocabulary] = useState<string[]>([]);

  const setTfidfMatrix = (matrix: number[][], vocab: string[]) => {
    setMatrix(matrix);
    setVocabulary(vocab);
  };

  return (
    <SpamContext.Provider value={{ tfidfMatrix, vocabulary, setTfidfMatrix }}>
      {children}
    </SpamContext.Provider>
  );
}

// ── Hook de consumo ────────────────────────────────────────────────────────────

/**
 * Hook para consumir el SpamContext desde cualquier componente descendiente
 * del SpamProvider.
 *
 * Uso:
 *   const { tfidfMatrix, vocabulary } = useSpamContext();
 */
export function useSpamContext(): SpamContextValue {
  return useContext(SpamContext);
}
