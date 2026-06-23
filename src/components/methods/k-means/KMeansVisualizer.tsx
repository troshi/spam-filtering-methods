/**
 * KMeansVisualizer.tsx
 *
 * Componente orquestador del visualizador K-Means.
 *
 * Fuente de datos (misma lógica que DifferentialEvolutionVisualizer):
 *  1. tfidfMatrix del SpamContext (publicada por TFIDFVisualizer)
 *  2. Fallback de ejemplo si el contexto está vacío
 *
 * Pestañas:
 *  1. Clusters     → documentos asignados a cada cluster con pureza ham/spam
 *  2. Centroides   → top-N dimensiones de cada centroide
 *  3. Convergencia → evolución de la distancia intra-cluster por iteración
 */

import { useMemo, useState } from "react";
import { Alert, Col, InputNumber, Row, Space, Statistic, Tabs, Typography } from "antd";
import { useKMeans } from "./useKMeans.ts";
import ViewClusters from "./ViewClusters";
import ViewCentroids from "./ViewCentroids";
import ViewConvergence from "./ViewConvergence";
import ViewChart from "./ViewChart";
import { headerBlock, rootContainer, COLOR_CONVERGED, COLOR_SPAM } from "./styles";
import { useSpamContext } from "../../../context/SpamContext";
import type { KMeansParams } from "./types";

const { Title, Text } = Typography;

// ── Fallback ───────────────────────────────────────────────────────────────────
// Datos de ejemplo de 4 dimensiones para cuando el contexto está vacío.
const FALLBACK_DATA: number[][] = [
  [0.12, 0.35, 0.00, 0.00],
  [0.12, 0.00, 0.52, 0.00],
  [0.12, 0.00, 0.00, 0.52],
  [0.00, 0.23, 0.00, 0.35],
  [0.00, 0.00, 0.35, 0.52],
  [0.12, 0.00, 0.00, 0.52],
  [0.00, 0.00, 0.46, 0.69],
  [0.10, 0.20, 0.30, 0.40],
];

export interface KMeansVisualizerProps {
  /** Número de clusters inicial (el usuario puede ajustarlo en el UI) */
  defaultK?: number;
}

/**
 * Punto de entrada del módulo K-Means.
 */
export default function KMeansVisualizer({ defaultK = 2 }: KMeansVisualizerProps) {
  const [activeTab, setActiveTab] = useState("chart");
  const [k, setK]                   = useState(defaultK);

  // Consumir la matriz TF-IDF publicada por TFIDFVisualizer
  const { tfidfMatrix, vocabulary } = useSpamContext();

  const fromContext  = tfidfMatrix !== null && tfidfMatrix.length > 0;
  const data         = fromContext ? tfidfMatrix : FALLBACK_DATA;
  const safeK        = Math.min(k, data.length);   // k no puede superar nº de puntos

  // Construir params memoizados para el hook
  const params: KMeansParams = useMemo(
    () => ({ data, k: safeK, maxIterations: 100 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, safeK]
  );

  const result = useKMeans(params);

  // SpamContext no expone los textos originales todavía; usamos el índice como fallback.
  // Las etiquetas (ham/spam) tampoco están en el contexto aún — se dejan vacías.
  const documentTexts: string[] = data.map((_, i) => `Documento ${i}`);
  const docLabels: string[] = [];

  const tabItems = [
    {
      key: "chart",
      label: "Gráfico",
      children: (
        <ViewChart
          result={result}
          labels={docLabels}
        />
      ),
    },
    {
      key: "clusters",
      label: "Clusters",
      children: (
        <ViewClusters
          result={result}
          documentTexts={documentTexts}
        />
      ),
    },
    {
      key: "centroids",
      label: "Centroides",
      children: (
        <ViewCentroids
          result={result}
          vocabulary={vocabulary}
        />
      ),
    },
    {
      key: "convergence",
      label: "Convergencia",
      children: (
        <ViewConvergence
          history={result.history}
          k={safeK}
        />
      ),
    },
  ];

  return (
    <div style={rootContainer}>
      {/* Encabezado */}
      <div style={headerBlock}>
        <Title level={3} style={{ margin: "0 0 4px" }}>
          K-Means Clustering
        </Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          {data.length} puntos · {data[0]?.length ?? 0} dimensiones · k = {safeK}
        </Text>
      </div>

      {/* Banner de fuente de datos */}
      {fromContext ? (
        <Alert
          type="success"
          showIcon
          style={{ marginBottom: 16 }}
          message="Datos obtenidos de TF-IDF"
          description={
            `${data.length} vectores × ${data[0]?.length ?? 0} términos. ` +
            (vocabulary.length > 0
              ? `Primeras dimensiones: ${vocabulary.slice(0, 6).join(", ")}${vocabulary.length > 6 ? "…" : ""}`
              : "")
          }
        />
      ) : (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="Usando datos de ejemplo"
          description="Navega primero a TF-IDF para usar los vectores del dataset como entrada."
        />
      )}

      {/* Control de k */}
      <Space style={{ marginBottom: 16 }}>
        <Text>Número de clusters (k):</Text>
        <InputNumber
          min={2}
          max={Math.min(8, data.length)}
          value={k}
          onChange={(v) => v && setK(v)}
          size="small"
          style={{ width: 70 }}
        />
        <Text type="secondary" style={{ fontSize: 12 }}>
          (máx. {Math.min(8, data.length)})
        </Text>
      </Space>

      {/* Estadísticas globales */}
      <Row gutter={[16, 16]} style={{ marginBottom: "1.5rem" }}>
        <Col xs={12} sm={6}>
          <Statistic
            title="Clusters"
            value={safeK}
            valueStyle={{ color: "#1677ff", fontSize: 16 }}
          />
        </Col>
        <Col xs={12} sm={6}>
          <Statistic
            title="Iteraciones"
            value={result.iterations}
            valueStyle={{ fontSize: 16 }}
          />
        </Col>
        <Col xs={12} sm={6}>
          <Statistic
            title="Dist. intra-cluster"
            value={result.totalDistance}
            precision={4}
            valueStyle={{
              color: result.totalDistance < 1 ? COLOR_CONVERGED : COLOR_SPAM,
              fontSize: 16,
            }}
          />
        </Col>
        <Col xs={12} sm={6}>
          <Statistic
            title="Documentos"
            value={data.length}
            valueStyle={{ fontSize: 16 }}
          />
        </Col>
      </Row>

      {/* Pestañas */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
        type="card"
        size="small"
      />
    </div>
  );
}
