/**
 * ViewMetrics.tsx
 *
 * Vista "Métricas de evaluación".
 * Muestra la matriz de confusión, métricas derivadas
 * y gráfico de barras comparativo (Recharts).
 */

import { Card, Col, Row, Space, Table, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { COLOR_HAM, COLOR_SPAM, COLOR_PRIMARY, COLOR_WARNING } from "./styles";
import type { NBMetrics } from "./types";

const { Text, Title } = Typography;

export interface ViewMetricsProps { metrics: NBMetrics; }

interface MetricRow { key: string; name: string; value: number; formula: string; }

function CmCell({ value, type }: { value: number; type: "tp"|"tn"|"fp"|"fn" }) {
  const cfg = {
    tp: { bg: "#fff1f0", color: COLOR_SPAM,    label: "TP" },
    tn: { bg: "#f6ffed", color: COLOR_HAM,     label: "TN" },
    fp: { bg: "#fffbe6", color: COLOR_WARNING, label: "FP" },
    fn: { bg: "#fffbe6", color: COLOR_WARNING, label: "FN" },
  }[type];
  return (
    <div style={{ background: cfg.bg, borderRadius: 8, padding: "12px 8px",
      textAlign: "center", minWidth: 90 }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: cfg.color }}>{value}</div>
      <div style={{ fontSize: 11, color: cfg.color, marginTop: 2 }}>{cfg.label}</div>
    </div>
  );
}

const COLORS = [COLOR_PRIMARY, COLOR_SPAM, COLOR_HAM, "#722ed1", "#13c2c2"];

export default function ViewMetrics({ metrics }: ViewMetricsProps) {
  const { confusionMatrix: cm, accuracy, precision, recall, f1, specificity } = metrics;

  const metricRows: MetricRow[] = [
    { key: "accuracy",    name: "Accuracy",    value: accuracy,    formula: "(TP+TN)/total" },
    { key: "precision",   name: "Precision",   value: precision,   formula: "TP/(TP+FP)" },
    { key: "recall",      name: "Recall",      value: recall,      formula: "TP/(TP+FN)" },
    { key: "f1",          name: "F1-Score",    value: f1,          formula: "2·P·R/(P+R)" },
    { key: "specificity", name: "Specificity", value: specificity, formula: "TN/(TN+FP)" },
  ];

  const chartData = metricRows.map((r) => ({
    name: r.name, value: parseFloat((r.value * 100).toFixed(1)),
  }));

  const tableColumns: ColumnsType<MetricRow> = [
    { title: "Métrica", dataIndex: "name", key: "name",
      render: (v: string) => <Text strong>{v}</Text> },
    { title: "Valor", dataIndex: "value", key: "value", align: "right",
      render: (v: number) => (
        <Text strong style={{ color: v >= 0.8 ? COLOR_HAM : v >= 0.5 ? COLOR_WARNING : COLOR_SPAM }}>
          {(v * 100).toFixed(1)}%
        </Text>
      ),
    },
    { title: "Fórmula", dataIndex: "formula", key: "formula",
      render: (v: string) => <Text code style={{ fontSize: 11 }}>{v}</Text> },
  ];

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="middle">
      {/* Matriz de confusión */}
      <Card size="small" title={<Text strong>Matriz de confusión (positivo = spam)</Text>}>
        <div style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr",
          gap: 8, alignItems: "center", maxWidth: 420, margin: "0 auto" }}>
          <div />
          <Text style={{ textAlign: "center", fontSize: 12, color: "#6b7280" }}>Pred. ham</Text>
          <Text style={{ textAlign: "center", fontSize: 12, color: "#6b7280" }}>Pred. spam</Text>
          <Text style={{ fontSize: 12, color: "#6b7280" }}>Real ham</Text>
          <CmCell value={cm.TN} type="tn" />
          <CmCell value={cm.FP} type="fp" />
          <Text style={{ fontSize: 12, color: "#6b7280" }}>Real spam</Text>
          <CmCell value={cm.FN} type="fn" />
          <CmCell value={cm.TP} type="tp" />
        </div>
        <Text type="secondary" style={{ display: "block", marginTop: 12, fontSize: 11 }}>
          TP=spam correcto · TN=ham correcto · FP=falsa alarma · FN=spam no detectado
        </Text>
      </Card>

      <Row gutter={16}>
        <Col xs={24} lg={12}>
          <Card size="small" title={<Text strong>Métricas</Text>}>
            <Table<MetricRow> columns={tableColumns} dataSource={metricRows}
              rowKey="key" pagination={false} size="small" />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title={<Text strong>Comparativa</Text>}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => `${v}%`} />
                <Tooltip formatter={(v: number) => [`${v}%`]} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                  <LabelList dataKey="value" position="top"
                    formatter={(v: number) => `${v}%`}
                    style={{ fontSize: 11, fontWeight: 600 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>
      <Title level={5} style={{ margin: 0, color: "#9ca3af", fontWeight: 400, fontSize: 12 }}>
        Nota: métricas calculadas sobre el corpus de entrenamiento completo (sin separación train/test).
      </Title>
    </Space>
  );
}
