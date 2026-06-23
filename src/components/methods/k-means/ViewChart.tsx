/**
 * ViewChart.tsx
 *
 * Vista "Gráfico de clusters" para K-Means.
 *
 * Proyecta los vectores TF-IDF N-dimensionales a 2D usando PCA (usePCA)
 * y los renderiza con un ScatterChart de Recharts.
 *
 * Elementos visuales:
 *  - Un <Scatter> por cluster: puntos coloreados por cluster
 *  - Un <Scatter> adicional para los centroides: marcador estrella (★) más grande
 *  - Tooltip con índice de documento, cluster asignado y coordenadas PC1/PC2
 *  - Leyenda con colores de cluster + centroides
 *  - Badges con la varianza explicada por PC1 y PC2
 *
 * Nota: cuando los datos son de alta dimensión (TF-IDF real), el gráfico
 * muestra la proyección más informativa posible en 2D.
 * Para datos de pocas dimensiones (fallback) la representación es exacta.
 */

import {
  CartesianGrid,
  Legend,
  ReferenceLine,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import type { TooltipProps } from "recharts";
import { Card, Space, Tag, Typography } from "antd";
import { usePCA } from "./usePCA";
import { CLUSTER_COLORS } from "./styles";
import type { KMeansResult } from "./types";

const { Text } = Typography;

// ── Colores y formas ───────────────────────────────────────────────────────────

/** Color del marcador de centroide */
const CENTROID_COLOR = "#000";
/** Tamaño normal de punto de documento */
const POINT_SIZE = 28;
/** Tamaño del marcador de centroide */
const CENTROID_SIZE = 80;

// ── Tooltip personalizado ──────────────────────────────────────────────────────

interface TooltipPayload {
  index: number;
  cluster?: number;
  pc1: number;
  pc2: number;
  isCentroid?: boolean;
  label?: string;
}

/**
 * Tooltip que aparece al pasar el ratón sobre un punto del scatter.
 * Muestra: tipo (doc/centroide), índice, cluster, etiqueta y coordenadas.
 *
 * Recharts pasa `active` y `payload` como props no declaradas en TooltipProps<V,N>,
 * por lo que se reciben via `unknown` y se castean internamente.
 */
function CustomTooltip(props: TooltipProps<number, string>) {
  const { active } = props;
  // Recharts inyecta `payload` en runtime aunque no esté en el tipo genérico
  const payload = (props as unknown as { payload?: Array<{ payload?: TooltipPayload }> }).payload;
  if (!active || !payload?.length) return null;

  const d = payload[0]?.payload;
  if (!d) return null;

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: 8,
        padding: "8px 12px",
        fontSize: 12,
        boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
        minWidth: 160,
      }}
    >
      {d.isCentroid ? (
        <>
          <Text strong style={{ color: CENTROID_COLOR }}>
            ★ Centroide {d.index}
          </Text>
          <br />
          <Text style={{ color: CLUSTER_COLORS[d.index % CLUSTER_COLORS.length] }}>
            Cluster {d.index}
          </Text>
        </>
      ) : (
        <>
          <Text strong>Doc {d.index}</Text>
          {d.label && (
            <>
              {" "}
              <Tag
                color={d.label === "spam" ? "error" : "success"}
                style={{ fontSize: 10, padding: "0 4px", margin: 0 }}
              >
                {d.label}
              </Tag>
            </>
          )}
          <br />
          <Text style={{ color: CLUSTER_COLORS[(d.cluster ?? 0) % CLUSTER_COLORS.length] }}>
            Cluster {d.cluster}
          </Text>
        </>
      )}
      <div style={{ marginTop: 4, color: "#6b7280" }}>
        PC1: {d.pc1.toFixed(4)}
        <br />
        PC2: {d.pc2.toFixed(4)}
      </div>
    </div>
  );
}

// ── Props ──────────────────────────────────────────────────────────────────────

export interface ViewChartProps {
  result: KMeansResult;
  /** Etiquetas originales de los documentos ("ham" | "spam") */
  labels?: string[];
}

// ── Componente principal ───────────────────────────────────────────────────────

/**
 * Renderiza el scatter plot 2D con la proyección PCA de los clusters K-Means.
 *
 * Construye una serie <Scatter> por cluster (para colorear individualmente)
 * más una serie extra para los centroides.
 */
export default function ViewChart({ result, labels = [] }: ViewChartProps) {
  const { clusters, clusterIndices, centroids, assignments } = result;

  // Proyectar todos los puntos + centroides a 2D con PCA
  const allPoints = clusters.flat();
  const { points: allPCA, centroids: centroidsPCA, explainedVariance } =
    usePCA(allPoints, centroids);

  // Reconstruir el índice original de cada punto en allPCA
  // (clusters.flat() concatena los puntos en orden de cluster)
  const flatOriginalIndices: number[] = clusterIndices.flat();

  // Construir los datos por cluster para Recharts
  // Cada serie es un array de { pc1, pc2, index, cluster, label }
  const clusterSeries = clusters.map((_, ci) => {
    return allPCA
      .filter((_, pi) => assignments[flatOriginalIndices[pi]] === ci)
      .map((p) => ({
        pc1: p.pc1,
        pc2: p.pc2,
        index: flatOriginalIndices[p.index],
        cluster: ci,
        label: labels[flatOriginalIndices[p.index]] ?? "",
        isCentroid: false,
      }));
  });

  // Datos de centroides para su propia serie
  const centroidSeries = centroidsPCA.map((p) => ({
    pc1: p.pc1,
    pc2: p.pc2,
    index: p.index,
    cluster: p.index,
    isCentroid: true,
  }));

  const [var1, var2] = explainedVariance;

  return (
    <Card
      size="small"
      title={
        <Space wrap>
          <Text strong>Proyección 2D — PCA</Text>
          <Tag color="blue">PC1 ≈ {var1}% varianza</Tag>
          <Tag color="cyan">PC2 ≈ {var2}% varianza</Tag>
          <Tag color="default">
            Total explicado: ~{Math.min(var1 + var2, 100)}%
          </Tag>
        </Space>
      }
    >
      <ResponsiveContainer width="100%" height={480}>
        <ScatterChart margin={{ top: 20, right: 30, bottom: 40, left: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />

          <XAxis
            type="number"
            dataKey="pc1"
            name="PC1"
            label={{
              value: `PC1 (${var1}%)`,
              position: "insideBottom",
              offset: -20,
              style: { fontSize: 12, fill: "#6b7280" },
            }}
            tick={{ fontSize: 11 }}
            tickFormatter={(v: number) => v.toFixed(2)}
          />
          <YAxis
            type="number"
            dataKey="pc2"
            name="PC2"
            label={{
              value: `PC2 (${var2}%)`,
              angle: -90,
              position: "insideLeft",
              offset: 10,
              style: { fontSize: 12, fill: "#6b7280" },
            }}
            tick={{ fontSize: 11 }}
            tickFormatter={(v: number) => v.toFixed(2)}
          />

          {/* Líneas de referencia en el origen */}
          <ReferenceLine x={0} stroke="#d1d5db" strokeDasharray="4 4" />
          <ReferenceLine y={0} stroke="#d1d5db" strokeDasharray="4 4" />

          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="top"
            formatter={(value: string) => (
              <span style={{ fontSize: 12 }}>{value}</span>
            )}
          />

          {/* Un Scatter por cluster */}
          {clusterSeries.map((data, ci) => (
            <Scatter
              key={`cluster-${ci}`}
              name={`Cluster ${ci} (${data.length})`}
              data={data}
              fill={CLUSTER_COLORS[ci % CLUSTER_COLORS.length]}
              fillOpacity={0.75}
              r={Math.sqrt(POINT_SIZE / Math.PI)}
            />
          ))}

          {/* Scatter para los centroides */}
          <Scatter
            name="Centroides ★"
            data={centroidSeries}
            fill={CENTROID_COLOR}
            shape={(props: unknown) => <CentroidShape {...(props as CentroidShapeProps)} />}
            r={Math.sqrt(CENTROID_SIZE / Math.PI)}
          />
        </ScatterChart>
      </ResponsiveContainer>

      <div style={{ textAlign: "center", marginTop: 4, fontSize: 11, color: "#9ca3af" }}>
        Cada punto es un documento. Los ★ son los centroides finales.
        La posición es la proyección PCA de los vectores TF-IDF.
      </div>
    </Card>
  );
}

// ── Forma personalizada para centroides ───────────────────────────────────────

interface CentroidShapeProps {
  cx?: number;
  cy?: number;
  index?: number;
}

/**
 * Renderiza un marcador de estrella SVG para los centroides.
 * El color de relleno corresponde al cluster que representa.
 */
function CentroidShape({ cx = 0, cy = 0, index = 0 }: CentroidShapeProps) {
  const color = CLUSTER_COLORS[index % CLUSTER_COLORS.length];
  const r = 10;

  // Coordenadas de una estrella de 5 puntas centrada en (cx, cy)
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const radius = i % 2 === 0 ? r : r * 0.45;
    return `${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`;
  }).join(" ");

  return (
    <polygon
      points={points}
      fill={color}
      stroke="#fff"
      strokeWidth={1.5}
      opacity={0.95}
    />
  );
}
