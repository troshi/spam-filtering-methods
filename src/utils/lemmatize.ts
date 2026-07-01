/**
 * lemmatize.ts
 *
 * Lematización liviana sin dependencias externas.
 *
 * Implementa:
 *  1. Normalización de abreviaturas SMS (smsDictionary)
 *  2. Stemmer de Porter simplificado para inglés
 *     (maneja los sufijos más comunes: -ing, -ed, -er, -est, -ly, -tion, etc.)
 *
 * Esta implementación sustituye a wink-nlp para evitar el problema de
 * compatibilidad de ese paquete CJS con el bundler Vite/rolldown.
 * Para un sistema de producción se recomendaría usar natural o compromise.
 */

import { smsDictionary } from "../data/sms-dictionary";

// ── Reglas de stemming simplificado (subconjunto de Porter) ───────────────────

interface StemRule {
  suffix: string;
  replacement: string;
  minStem: number; // longitud mínima del stem resultante
}

const STEM_RULES: StemRule[] = [
  // Plurales y conjugaciones
  { suffix: "ational", replacement: "ate",  minStem: 3 },
  { suffix: "tional",  replacement: "tion", minStem: 3 },
  { suffix: "enci",    replacement: "ence", minStem: 3 },
  { suffix: "anci",    replacement: "ance", minStem: 3 },
  { suffix: "izer",    replacement: "ize",  minStem: 3 },
  { suffix: "ising",   replacement: "ise",  minStem: 3 },
  { suffix: "izing",   replacement: "ize",  minStem: 3 },
  { suffix: "ation",   replacement: "ate",  minStem: 3 },
  { suffix: "ations",  replacement: "ate",  minStem: 3 },
  { suffix: "alism",   replacement: "al",   minStem: 3 },
  { suffix: "iness",   replacement: "i",    minStem: 3 },
  { suffix: "ness",    replacement: "",     minStem: 4 },
  { suffix: "ment",    replacement: "",     minStem: 4 },
  { suffix: "ments",   replacement: "",     minStem: 4 },
  { suffix: "ical",    replacement: "ic",   minStem: 3 },
  { suffix: "ance",    replacement: "",     minStem: 4 },
  { suffix: "ence",    replacement: "",     minStem: 4 },
  { suffix: "able",    replacement: "",     minStem: 4 },
  { suffix: "ible",    replacement: "",     minStem: 4 },
  { suffix: "ful",     replacement: "",     minStem: 4 },
  { suffix: "ous",     replacement: "",     minStem: 4 },
  { suffix: "ive",     replacement: "",     minStem: 4 },
  { suffix: "ing",     replacement: "",     minStem: 3 },
  { suffix: "ied",     replacement: "y",    minStem: 3 },
  { suffix: "ies",     replacement: "y",    minStem: 3 },
  { suffix: "ed",      replacement: "",     minStem: 3 },
  { suffix: "er",      replacement: "",     minStem: 3 },
  { suffix: "est",     replacement: "",     minStem: 3 },
  { suffix: "ly",      replacement: "",     minStem: 3 },
  { suffix: "al",      replacement: "",     minStem: 4 },
  { suffix: "ion",     replacement: "",     minStem: 4 },
  { suffix: "ity",     replacement: "",     minStem: 4 },
  { suffix: "ism",     replacement: "",     minStem: 4 },
  { suffix: "ist",     replacement: "",     minStem: 4 },
  { suffix: "ize",     replacement: "",     minStem: 4 },
  { suffix: "ise",     replacement: "",     minStem: 4 },
  { suffix: "s",       replacement: "",     minStem: 3 },
];

/**
 * Aplica el primer sufijo que coincida y produzca un stem válido.
 * Si ninguna regla aplica, devuelve la palabra original.
 */
function stem(word: string): string {
  for (const rule of STEM_RULES) {
    if (word.endsWith(rule.suffix)) {
      const stemmed = word.slice(0, word.length - rule.suffix.length) + rule.replacement;
      if (stemmed.length >= rule.minStem) {
        return stemmed;
      }
    }
  }
  return word;
}

// ── API pública ────────────────────────────────────────────────────────────────

/**
 * Normaliza abreviaturas SMS y aplica stemming a una lista de tokens.
 *
 * Pasos:
 *  1. Sustituir abreviatura SMS si existe en smsDictionary
 *  2. Aplicar stemmer para reducir el token a su raíz
 *  3. Filtrar tokens vacíos resultantes
 *
 * @param tokens  Lista de tokens ya en minúsculas y sin stopwords
 * @returns       Lista de stems en minúsculas, sin tokens vacíos
 */
export function normalizeAndLemmatize(tokens: string[]): string[] {
  return tokens
    .map((token) => {
      // 1. Normalizar abreviatura SMS
      const normalized = smsDictionary[token.toLowerCase()] ?? token.toLowerCase();
      // Si la sustitución contiene espacios (ej. "be right back"), tomamos la primera palabra
      const word = normalized.split(" ")[0];
      // 2. Aplicar stemmer
      return stem(word);
    })
    .filter((t) => typeof t === "string" && t.length > 1);
}
