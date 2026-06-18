/**
 * ViewConvergence.tsx
 *
 * Vista "Convergencia".
 *
 * Tabla que muestra la evolución de la distancia total intra-cluster
 * iteración por iteración.
 *
 * Columnas: iteración | distancia total (barra coloreada) | ¿convergió?
 *
 * La distancia total intra-cluster es la métrica de calidad del clustering:
 *  - Disminuye en cada iteración (K-Means garantiza esto)
 *  - Llega a 0 solo si todos los puntos coinciden exactamente con su centroide
 *  - La última fila marcada como "convergida" indica que los centroides no cambiaron
 */

import { Card, Progress, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  COLOR_CONVERGED,
  COLOR_SPAM,
  distanceBarColor,
} from "./styles";
import type { IterationRecord } from "./types";

const { Text } = Typography;

export interface ViewConvergenceProps {
  history: IterationRecord[];
  k: number;
}

interface ConvergenceRow {
  key: number;
  iteration: number;
  totalDistance: number;
  converged: boolean;
  delta: number; // reducción respecto a la iteración anterior
}

/**
 * Renderiza la tabla de convergencia con barra coloreada por distancia relativa.
 */
export default function ViewConvergence({ history, k }: ViewConvergenceProps) {
  if (history.length === 0) return null;

  const maxDist = Math.max(...history.map((h) => h.totalDistance));
  const firstDist = history[0].totalDistance;
  const lastDist  = history[history.length - 1].totalDistance;
  const improvement = firstDist - lastDist;

  const rows: ConvergenceRow[] = history.map((h, i) => ({
    key: h.iteration,
    iteration: h.iteration,
    totalDistance: h.totalDistance,
    converged: h.converged,
    delta: i === 0 ? 0 : history[i - 1].totalDistance - h.totalDistance,
  }));

  const columns: ColumnsType<ConvergenceRow> = [
    {
      title: "Iter.",
      dataIndex: "iteration",
      key: "iteration",
      width: 60,
      render: (v: number) => <Text strong>{v}</Text>,
    },
    {
      title: "Distancia intra-cluster total",
      dataIndex: "totalDistance",
      key: "totalDistance",
      render: (v: number) => {
        const pct   = maxDist > 0 ? Math.round((v / maxDist) * 100) : 0;
        const color = distanceBarColor(v, maxDist);
        return (
          <Space style={{ minWidth: 240 }}>
            <Progress
              percent={pct}
              showInfo={false}
              strokeColor={color}
              size="small"
              style={{ width: 140, margin: 0 }}
            />
            <Text style={{ fontVariantNumeric: "tabular-nums", color, fontSize: 12, minWidth: 72 }}>
              {v.toFixed(4)}
            </Text>
          </Space>
        );
      },
    },
    {
      title: "Δ reducción",
      dataIndex: "delta",
      key: "delta",
      align: "right",
      width: 110,
      render: (v: number, _: ConvergenceRow, i: number) =>
        i === 0 ? (
          <Text type="secondary">—</Text>
        ) : (
          <Text
            style={{
              fontVariantNumeric: "tabular-nums",
              fontSize: 12,
              color: v > 0 ? COLOR_CONVERGED : COLOR_SPAM,
            }}
          >
            {v > 0 ? "−" : "+"}{Math.abs(v).toFixed(4)}
          </Text>
        ),
    },
    {
      title: "Estado",
      dataIndex: "converged",
      key: "converged",
      width: 130,
      align: "center",
      render: (v: boolean) =>
        v ? (
          <Tag color="success">Convergido ✓</Tag>
        ) : (
          <Tag color="processing">Actualizando</Tag>
        ),
    },
  ];

  return (
    <Card
      size="small"
      title={
        <Space wrap>
          <Text strong>Convergencia K-Means</Text>
          <Tag color="blue">k = {k}</Tag>
          <Tag color="blue">{history.length} iteraciones</Tag>
          <Tag color={improvement > 0 ? "success" : "default"}>
            Mejora: {improvement.toFixed(4)}
          </Tag>
        </Space>
      }
    >
      <Table
        columns={columns}
        dataSource={rows}
        pagination={false}
        size="small"
        scroll={{ x: "max-content" }}
        onRow={(row) => ({
          style: row.converged ? { backgroundColor: "#f6ffed" } : {},
        })}
      />
    </Card>
  );
}
