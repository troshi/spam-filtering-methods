/**
 * ViewPredictions.tsx
 *
 * Vista "Predicciones".
 * Tabla de documentos con: etiqueta real, clase predicha,
 * barra P(spam), resultado y fila expandible con top tokens.
 */

import { useState } from "react";
import { Card, Progress, Segmented, Space, Table, Tag, Tooltip, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { spamProbColor, numericCell } from "./styles";
import type { NBPrediction } from "./types";

const { Text } = Typography;

type FilterMode = "all" | "correct" | "wrong";

export interface ViewPredictionsProps {
  predictions: NBPrediction[];
  documentTexts?: string[];
}

export default function ViewPredictions({ predictions, documentTexts = [] }: ViewPredictionsProps) {
  const [filter, setFilter] = useState<FilterMode>("all");

  const displayed = predictions.filter((p) =>
    filter === "correct" ? p.correct : filter === "wrong" ? !p.correct : true
  );

  const correctCount = predictions.filter((p) => p.correct).length;
  const wrongCount   = predictions.length - correctCount;

  const columns: ColumnsType<NBPrediction> = [
    { title: "#", dataIndex: "index", key: "index", width: 50,
      render: (v: number) => <Text style={{ fontSize: 12 }}>{v}</Text> },
    { title: "Texto", key: "text",
      render: (_: unknown, row: NBPrediction) => {
        const t = documentTexts[row.index] ?? `Documento ${row.index}`;
        return <Text style={{ fontSize: 12 }}>{t.length > 70 ? t.slice(0, 70) + "…" : t}</Text>;
      },
    },
    { title: "Real", key: "actual", width: 75, align: "center",
      render: (_: unknown, row: NBPrediction) => (
        <Tag color={row.actual === "spam" ? "error" : "success"}>{row.actual}</Tag>
      ),
    },
    { title: "Predicción", key: "predicted", width: 85, align: "center",
      render: (_: unknown, row: NBPrediction) => (
        <Tag color={row.predicted === "spam" ? "error" : "success"}>{row.predicted}</Tag>
      ),
    },
    { title: "P(spam)", key: "prob", width: 200,
      render: (_: unknown, row: NBPrediction) => {
        const prob  = row.probabilities.spam;
        const color = spamProbColor(prob);
        return (
          <Space style={{ minWidth: 170 }}>
            <Progress percent={Math.round(prob * 100)} showInfo={false}
              strokeColor={color} size="small" style={{ width: 90, margin: 0 }} />
            <Text style={{ ...numericCell, color, minWidth: 40 }}>{(prob * 100).toFixed(1)}%</Text>
          </Space>
        );
      },
    },
    { title: "Resultado", key: "correct", width: 100, align: "center",
      render: (_: unknown, row: NBPrediction) =>
        row.correct ? <Tag color="success">✓ Correcto</Tag> : <Tag color="error">✗ Error</Tag>,
    },
  ];

  const expandedRowRender = (row: NBPrediction) => (
    <Space direction="vertical" size={4} style={{ padding: "8px 24px" }}>
      <Space wrap>
        <Text style={{ fontSize: 12 }} strong>→ spam:</Text>
        {row.topSpamTokens.map((t) => (
          <Tooltip key={t.term} title={`log P = ${t.logLikelihood.toFixed(5)}`}>
            <Tag color="error" style={{ fontSize: 11 }}>{t.term}</Tag>
          </Tooltip>
        ))}
      </Space>
      <Space wrap>
        <Text style={{ fontSize: 12 }} strong>→ ham:</Text>
        {row.topHamTokens.map((t) => (
          <Tooltip key={t.term} title={`log P = ${t.logLikelihood.toFixed(5)}`}>
            <Tag color="success" style={{ fontSize: 11 }}>{t.term}</Tag>
          </Tooltip>
        ))}
      </Space>
      <Text type="secondary" style={{ fontSize: 11 }}>
        score ham: {row.scores.ham.toFixed(4)} · score spam: {row.scores.spam.toFixed(4)}
      </Text>
    </Space>
  );

  return (
    <Card size="small" title={
      <Space wrap>
        <Text strong>Predicciones</Text>
        <Tag color="success">✓ {correctCount}</Tag>
        <Tag color="error">✗ {wrongCount}</Tag>
        <Segmented<FilterMode> size="small" value={filter} onChange={setFilter}
          options={[
            { label: "Todas",    value: "all" },
            { label: "Correctas", value: "correct" },
            { label: "Errores",   value: "wrong" },
          ]}
        />
      </Space>
    }>
      <Table<NBPrediction>
        columns={columns} dataSource={displayed} rowKey="index"
        size="small" pagination={{ pageSize: 10, size: "small", hideOnSinglePage: true }}
        expandable={{ expandedRowRender }} scroll={{ x: "max-content" }}
        onRow={(row) => ({
          style: { backgroundColor: row.correct
            ? (row.actual === "spam" ? "#fff1f0" : "#f6ffed")
            : "#fffbe6" },
        })}
      />
    </Card>
  );
}
