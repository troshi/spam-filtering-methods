/**
 * ViewClusters.tsx
 *
 * Vista "Clusters".
 *
 * Muestra los documentos asignados a cada cluster al finalizar K-Means.
 * Por cada cluster se renderiza una Card con:
 *  - Lista de documentos asignados (índice, etiqueta ham/spam, texto truncado)
 *  - Distribución ham/spam del cluster en Tags
 *  - Distancia media al centroide
 *
 * Útil para evaluar si K-Means separa correctamente spam de ham.
 */

import { Card, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  CLUSTER_COLORS,
  COLOR_HAM,
  COLOR_SPAM,
  clusterCardHeaderStyle,
  clusterCardStyle,
  clusterTitleStyle,
} from "./styles";
import type { KMeansResult } from "./types";

const { Text } = Typography;

export interface ViewClustersProps {
  result: KMeansResult;
  /** Textos originales de los documentos para mostrar en la tabla */
  documentTexts?: string[];
}

interface ClusterRow {
  key: number;
  docIndex: number;
  label: string;
  text: string;
  distance: number;
}

/**
 * Renderiza una Card por cluster con la tabla de documentos asignados.
 */
export default function ViewClusters({
  result,
  documentTexts = [],
}: ViewClustersProps) {
  const { clusters, clusterIndices, centroids, labels } = result;

  if (clusters.length === 0) return null;

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="middle">
      {/* Leyenda */}
      <Space wrap>
        {clusters.map((_, ci) => (
          <Tag key={ci} color={CLUSTER_COLORS[ci % CLUSTER_COLORS.length]}>
            Cluster {ci} — {clusters[ci].length} docs
          </Tag>
        ))}
      </Space>

      {clusters.map((clusterPoints, ci) => {
        const indices = clusterIndices[ci];
        const centroid = centroids[ci];

        // Construir filas para la tabla
        const rows: ClusterRow[] = indices.map((docIdx, localIdx) => {
          const point = clusterPoints[localIdx];
          const dist = Math.sqrt(
            point.reduce((s, v, d) => s + (v - (centroid[d] ?? 0)) ** 2, 0)
          );
          return {
            key: docIdx,
            docIndex: docIdx,
            label: labels[docIdx] ?? "—",
            text: documentTexts[docIdx] ?? `Documento ${docIdx}`,
            distance: dist,
          };
        });

        // Contadores ham / spam dentro del cluster
        const hamCount  = rows.filter((r) => r.label === "ham").length;
        const spamCount = rows.filter((r) => r.label === "spam").length;
        const purity    = rows.length > 0
          ? Math.max(hamCount, spamCount) / rows.length
          : 0;

        const columns: ColumnsType<ClusterRow> = [
          {
            title: "#",
            dataIndex: "docIndex",
            key: "docIndex",
            width: 50,
            render: (v: number) => (
              <Text style={{ color: CLUSTER_COLORS[ci % CLUSTER_COLORS.length] }}>
                {v}
              </Text>
            ),
          },
          {
            title: "Etiqueta",
            dataIndex: "label",
            key: "label",
            width: 80,
            render: (v: string) => (
              <Tag color={v === "spam" ? "error" : "success"}>{v}</Tag>
            ),
          },
          {
            title: "Texto",
            dataIndex: "text",
            key: "text",
            render: (v: string) => (
              <Text style={{ fontSize: 12 }}>
                {v.length > 80 ? v.slice(0, 80) + "…" : v}
              </Text>
            ),
          },
          {
            title: "Dist. centroide",
            dataIndex: "distance",
            key: "distance",
            width: 130,
            align: "right",
            render: (v: number) => (
              <Text style={{ fontVariantNumeric: "tabular-nums", fontSize: 12 }}>
                {v.toFixed(4)}
              </Text>
            ),
          },
        ];

        return (
          <Card
            key={ci}
            size="small"
            style={clusterCardStyle(ci)}
            styles={{ header: clusterCardHeaderStyle(ci) }}
            title={
              <Space wrap>
                <Text strong style={clusterTitleStyle(ci)}>
                  Cluster {ci}
                </Text>
                <Tag color={COLOR_HAM}>ham: {hamCount}</Tag>
                <Tag color={COLOR_SPAM}>spam: {spamCount}</Tag>
                <Tag color="default">
                  pureza: {(purity * 100).toFixed(1)}%
                </Tag>
              </Space>
            }
          >
            <Table<ClusterRow>
              columns={columns}
              dataSource={rows}
              rowKey="key"
              pagination={{ pageSize: 10, size: "small", hideOnSinglePage: true }}
              size="small"
            />
          </Card>
        );
      })}
    </Space>
  );
}
