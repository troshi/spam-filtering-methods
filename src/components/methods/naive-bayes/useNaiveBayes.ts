/**
 * useNaiveBayes.ts
 *
 * Clasificador Naive Bayes Multinomial con suavizado de Laplace.
 *
 * ENTRENAMIENTO
 *   1. Contar documentos por clase → log P(c)
 *   2. Construir vocabulario V
 *   3. Contar ocurrencias de cada término por clase
 *   4. log P(t|c) = log( (count(t,c) + α) / (totalTokens(c) + α·|V|) )
 *
 * CLASIFICACIÓN
 *   score(c) = log P(c) + Σ log P(ti|c)
 *   predicted = argmax_c score(c)
 *   probabilities = softmax(scores)
 */

import { useMemo } from "react";
import type {
  NaiveBayesParams, NaiveBayesResult, NBClass,
  NBModel, NBPrediction, ConfusionMatrix, NBMetrics,
} from "./types";

// ── Entrenamiento ──────────────────────────────────────────────────────────────

function train(lemmasPerDoc: string[][], labels: string[], alpha: number): NBModel {
  const totalDocs  = lemmasPerDoc.length;
  const vocabulary = [...new Set(lemmasPerDoc.flat())].sort();
  const vocabSize  = vocabulary.length;

  const classCounts: Record<NBClass, number>             = { ham: 0, spam: 0 };
  const termCounts:  Record<NBClass, Record<string, number>> = { ham: {}, spam: {} };
  const tokenCounts: Record<NBClass, number>             = { ham: 0, spam: 0 };

  for (let i = 0; i < lemmasPerDoc.length; i++) {
    const cls = (labels[i] === "spam" ? "spam" : "ham") as NBClass;
    classCounts[cls]++;
    for (const t of lemmasPerDoc[i]) {
      termCounts[cls][t] = (termCounts[cls][t] ?? 0) + 1;
      tokenCounts[cls]++;
    }
  }

  const logPrior: Record<NBClass, number> = {
    ham:  Math.log((classCounts.ham  || 1) / totalDocs),
    spam: Math.log((classCounts.spam || 1) / totalDocs),
  };

  const logLikelihood: Record<NBClass, Record<string, number>> = { ham: {}, spam: {} };
  for (const cls of ["ham", "spam"] as NBClass[]) {
    const denom = tokenCounts[cls] + alpha * vocabSize;
    for (const t of vocabulary) {
      logLikelihood[cls][t] = Math.log(((termCounts[cls][t] ?? 0) + alpha) / denom);
    }
  }

  return { vocabulary, logPrior, logLikelihood, classCounts, tokenCounts, totalDocs };
}

// ── Softmax 2 clases ───────────────────────────────────────────────────────────

function softmax2(sHam: number, sSpam: number): Record<NBClass, number> {
  const m   = Math.max(sHam, sSpam);
  const eH  = Math.exp(sHam  - m);
  const eS  = Math.exp(sSpam - m);
  const sum = eH + eS;
  return { ham: eH / sum, spam: eS / sum };
}

// ── Clasificación de un documento ─────────────────────────────────────────────

function classify(
  index: number, lemmas: string[], actual: NBClass, model: NBModel
): NBPrediction {
  const { logPrior, logLikelihood, vocabulary } = model;

  const scores: Record<NBClass, number> = { ham: logPrior.ham, spam: logPrior.spam };

  // Fallback OOV: log-likelihood mínimo del vocabulario
  const minH = Math.min(...vocabulary.map((t) => logLikelihood.ham[t]  ?? 0));
  const minS = Math.min(...vocabulary.map((t) => logLikelihood.spam[t] ?? 0));

  for (const t of lemmas) {
    scores.ham  += logLikelihood.ham[t]  ?? minH;
    scores.spam += logLikelihood.spam[t] ?? minS;
  }

  const predicted     = scores.spam > scores.ham ? "spam" : "ham";
  const probabilities = softmax2(scores.ham, scores.spam);
  const unique        = [...new Set(lemmas)];

  const topSpamTokens = unique
    .map((t) => ({ term: t, logLikelihood: logLikelihood.spam[t] ?? minS }))
    .sort((a, b) => b.logLikelihood - a.logLikelihood).slice(0, 5);

  const topHamTokens = unique
    .map((t) => ({ term: t, logLikelihood: logLikelihood.ham[t] ?? minH }))
    .sort((a, b) => b.logLikelihood - a.logLikelihood).slice(0, 5);

  return {
    index, lemmas, predicted, actual,
    correct: predicted === actual,
    scores, probabilities, topSpamTokens, topHamTokens,
  };
}

// ── Métricas ───────────────────────────────────────────────────────────────────

function computeMetrics(predictions: NBPrediction[]): NBMetrics {
  const cm: ConfusionMatrix = { TP: 0, TN: 0, FP: 0, FN: 0 };
  for (const p of predictions) {
    if      (p.actual === "spam" && p.predicted === "spam") cm.TP++;
    else if (p.actual === "ham"  && p.predicted === "ham")  cm.TN++;
    else if (p.actual === "ham"  && p.predicted === "spam") cm.FP++;
    else                                                     cm.FN++;
  }
  const { TP, TN, FP, FN } = cm;
  const total     = TP + TN + FP + FN;
  const accuracy    = total     > 0 ? (TP + TN) / total : 0;
  const precision   = TP + FP  > 0 ? TP / (TP + FP)    : 0;
  const recall      = TP + FN  > 0 ? TP / (TP + FN)    : 0;
  const f1          = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const specificity = TN + FP  > 0 ? TN / (TN + FP)    : 0;
  return { confusionMatrix: cm, accuracy, precision, recall, f1, specificity };
}

// ── Hook público ───────────────────────────────────────────────────────────────

/** Entrena NB y clasifica todos los documentos. Resultado memoizado. */
export function useNaiveBayes(params: NaiveBayesParams): NaiveBayesResult {
  return useMemo(() => {
    const { lemmasPerDoc, labels, alpha = 1.0 } = params;
    if (lemmasPerDoc.length === 0) {
      const empty: NBModel = {
        vocabulary: [], logPrior: { ham: 0, spam: 0 },
        logLikelihood: { ham: {}, spam: {} },
        classCounts: { ham: 0, spam: 0 }, tokenCounts: { ham: 0, spam: 0 }, totalDocs: 0,
      };
      return {
        model: empty, predictions: [],
        metrics: { confusionMatrix: { TP:0,TN:0,FP:0,FN:0 }, accuracy:0, precision:0, recall:0, f1:0, specificity:0 },
      };
    }
    const model       = train(lemmasPerDoc, labels, alpha);
    const predictions = lemmasPerDoc.map((lemmas, i) =>
      classify(i, lemmas, (labels[i] === "spam" ? "spam" : "ham"), model)
    );
    return { model, predictions, metrics: computeMetrics(predictions) };
  }, [params]);
}
