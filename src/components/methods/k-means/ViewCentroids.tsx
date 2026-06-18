/**
 * ViewCentroids.tsx
 *
 * Vista "Centroides".
 *
 * Muestra los vectores centroide finales de cada cluster.
 * Dado que los vectores TF-IDF son de alta dimensión, la tabla
 * solo muestra las top-N dimensiones con mayor valor para cada centroide,
 * lo que equivale a ver los términos más representativos del cluster.
 *
 * Columnas: dimensión (término) | valor (barra + número) | ranking
 */

import { Card, Progress, Select, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useState } from "react";
import {
  CLUSTER_COLORS,
  clusterCardHeaderStyle,
  clusterCardStyle,
  clusterTitleStyle,
  COLOR_SECONDARY,
} from "./styles";
import type { KMeansResult } from "./types";

const { Text } = Typography;

const TOP_N_OPTIONS = [5, 10, 20, 50];

export interface ViewCentroidsProps {
  result: KMeansResult;
  /** Nombres de las dimensiones (términos del vocabulario TF-IDF) */
  vocabulary?: string[];
}

interface DimRow {
  key: string;
  dim: number;
  name: string;
  value: number;
}

/**
 * Muestra las top-N dimensiones de cada centroide como tabla.
 * Un Select permite cambiar el número de dimensiones visibles.
 */
export default function ViewCentroids({ result, vocabulary = [] }: ViewCentroidsProps) {
  const [topN, setTopN] = useState(10);

  const { centroids, clusters } = result;
  if (centroids.length === 0) return null;

  // Valor máximo en todos los centroides (para normalizar barras)
  const maxVal = Math.max(...centroids.flatMap((c) => c));

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="middle">
      <Space>
        <Text type="secondary" style={{ fontSize: 13 }}>
          Mostrar top
        </Text>
        <Select
          size="small"
          value={topN}
          onChange={setTopN}
          style={{ width: 80 }}
          options={TOP_N_OPTIONS.map((n) => ({ value: n, label: n }))}
        />
        <Text type="secondary" style={{ fontSize: 13 }}>
          dimensiones por centroide
        </Text>
      </Space>

      {centroids.map((centroid, ci) => {
        // Ordenar dimensiones por valor descendente y tomar las top-N
        const rows: DimRow[] = centroid
          .map((value, dim) => ({
            key: `d${dim}`,
            dim,
            name: vocabulary[dim] ?? `d${dim}`,
            value,
          }))
          .sort((a, b) => b.value - a.value)
          .slice(0, topN);

        const columns: ColumnsType<DimRow> = [
          {
            title: "Término / Dimensión",
            dataIndex: "name",
            key: "name",
            width: 160,
            render: (v: string) => <Text code style={{ fontSize: 12 }}>{v}</Text>,
          },
          {
            title: "Valor centroide",
            dataIndex: "value",
            key: "value",
            render: (v: number) => {
              const pct = maxVal > 0 ? Math.round((v / maxVal) * 100) : 0;
              return (
                <Space style={{ minWidth: 200 }}>
                  <Progress
                    percent={pct}
                    showInfo={false}
                    strokeColor={CLUSTER_COLORS[ci % CLUSTER_COLORS.length]}
                    size="small"
                    style={{ width: 120, margin: 0 }}
                  />
                  <Text style={{ fontSize: 12, color: COLOR_SECONDARY, fontVariantNumeric: "tabular-nums", minWidth: 52 }}>
                    {v.toFixed(5)}
                  </Text>
                </Space>
              );
            },
          },
          {
            title: "Rank",
            key: "rank",
            width: 60,
            align: "center",
            render: (_: unknown, __: DimRow, idx: number) => (
              <Tag style={{ fontSize: 11, margin: 0 }}>#{idx + 1}</Tag>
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
              <Space>
                <Text strong style={clusterTitleStyle(ci)}>
                  Centroide {ci}
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {clusters[ci]?.length ?? 0} documentos asignados
                </Text>
              </Space>
            }
          >
            <Table<DimRow>
              columns={columns}
              dataSource={rows}
              rowKey="key"
              pagination={false}
              size="small"
            />
          </Card>
        );
      })}
    </Space>
  );
}
