/**
 * NaiveBayesVisualizer.tsx
 *
 * Orquestador del módulo Naive Bayes Multinomial.
 *
 * Consume SpamContext: lemmasPerDoc, labels, documentTexts (publicados por TFIDFVisualizer).
 *
 * Pestañas:
 *  1. Entrenamiento → priors + log-verosimilitudes por término
 *  2. Predicciones  → predicción vs. ground truth por documento
 *  3. Métricas      → matriz de confusión + accuracy/precision/recall/F1
 */

import { useMemo, useState } from "react";
import { Alert, Col, InputNumber, Row, Space, Statistic, Tabs, Typography } from "antd";
import { useNaiveBayes } from "./useNaiveBayes.ts";
import ViewTraining    from "./ViewTraining";
import ViewPredictions from "./ViewPredictions";
import ViewMetrics     from "./ViewMetrics";
import { headerBlock, rootContainer, COLOR_HAM, COLOR_SPAM } from "./styles";
import { useSpamContext } from "../../../context/SpamContext";
import type { NaiveBayesParams } from "./types";

const { Title, Text } = Typography;

// Fallback cuando el contexto aún no tiene datos
const FB_LEMMAS: string[][] = [
  ["free","win","prize","call","now"],
  ["hey","meet","lunch","tomorrow"],
  ["claim","reward","urgent","free","prize"],
  ["ok","see","later","today"],
  ["win","cash","click","link","free"],
  ["home","dinner","ready","come"],
  ["urgent","account","verify","call"],
  ["good","morning","coffee","ready"],
];
const FB_LABELS = ["spam","ham","spam","ham","spam","ham","spam","ham"];
const FB_TEXTS  = FB_LEMMAS.map((l, i) => `Doc ${i}: ${l.join(" ")}`);

export interface NaiveBayesVisualizerProps {
  defaultAlpha?: number;
}

export default function NaiveBayesVisualizer({ defaultAlpha = 1 }: NaiveBayesVisualizerProps) {
  const [activeTab, setActiveTab] = useState("training");
  const [alpha, setAlpha]         = useState(defaultAlpha);

  const { lemmasPerDoc, labels, documentTexts } = useSpamContext();
  const fromContext = lemmasPerDoc.length > 0 && labels.length > 0;

  const params: NaiveBayesParams = useMemo(
    () => ({
      lemmasPerDoc: fromContext ? lemmasPerDoc : FB_LEMMAS,
      labels:       fromContext ? labels        : FB_LABELS,
      alpha,
    }),
    [fromContext, lemmasPerDoc, labels, alpha]
  );

  const { model, predictions, metrics } = useNaiveBayes(params);
  const texts = fromContext ? documentTexts : FB_TEXTS;

  const correctCount = predictions.filter((p) => p.correct).length;
  const total        = predictions.length;

  const tabItems = [
    { key: "training",    label: "Entrenamiento",
      children: <ViewTraining model={model} /> },
    { key: "predictions", label: "Predicciones",
      children: <ViewPredictions predictions={predictions} documentTexts={texts} /> },
    { key: "metrics",     label: "Métricas",
      children: <ViewMetrics metrics={metrics} /> },
  ];

  return (
    <div style={rootContainer}>
      <div style={headerBlock}>
        <Title level={3} style={{ margin: "0 0 4px" }}>
          Naive Bayes Multinomial
        </Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          {total} documentos · vocabulario: {model.vocabulary.length} términos · α = {alpha}
        </Text>
      </div>

      {fromContext ? (
        <Alert type="success" showIcon style={{ marginBottom: 16 }}
          message="Datos obtenidos del pipeline TF-IDF"
          description={`${total} documentos · ${model.classCounts.ham} ham · ${model.classCounts.spam} spam`}
        />
      ) : (
        <Alert type="warning" showIcon style={{ marginBottom: 16 }}
          message="Usando datos de ejemplo"
          description="Navega primero a TF-IDF para entrenar con los documentos reales."
        />
      )}

      <Space style={{ marginBottom: 16 }}>
        <Text>Suavizado de Laplace (α):</Text>
        <InputNumber min={0.01} max={10} step={0.1} value={alpha}
          onChange={(v) => v && setAlpha(v)} size="small" style={{ width: 80 }} />
        <Text type="secondary" style={{ fontSize: 12 }}>
          0.01 = mínimo · 1 = estándar · 10 = máximo
        </Text>
      </Space>

      <Row gutter={[16, 16]} style={{ marginBottom: "1.5rem" }}>
        <Col xs={12} sm={6}>
          <Statistic title="Accuracy" value={`${(metrics.accuracy * 100).toFixed(1)}%`}
            valueStyle={{ color: metrics.accuracy >= 0.8 ? COLOR_HAM : COLOR_SPAM, fontSize: 16 }} />
        </Col>
        <Col xs={12} sm={6}>
          <Statistic title="F1-Score" value={`${(metrics.f1 * 100).toFixed(1)}%`}
            valueStyle={{ fontSize: 16 }} />
        </Col>
        <Col xs={12} sm={6}>
          <Statistic title="Correctas" value={`${correctCount} / ${total}`}
            valueStyle={{ color: COLOR_HAM, fontSize: 16 }} />
        </Col>
        <Col xs={12} sm={6}>
          <Statistic title="Vocabulario" value={model.vocabulary.length}
            valueStyle={{ fontSize: 16 }} />
        </Col>
      </Row>

      <Tabs activeKey={activeTab} onChange={setActiveTab}
        items={tabItems} type="card" size="small" />
    </div>
  );
}
