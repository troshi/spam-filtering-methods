/**
 * ViewTraining.tsx
 *
 * Vista "Entrenamiento".
 * Muestra P(ham), P(spam) y los términos más discriminativos
 * ordenados por |log P(t|spam) − log P(t|ham)|.
 */

import { useState } from "react";
import { Card, Col, Progress, Row, Select, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { COLOR_HAM, COLOR_SPAM, COLOR_WARNING, numericCell } from "./styles";
import type { NBModel } from "./types";

const { Text } = Typography;

export interface ViewTrainingProps { model: NBModel; }

interface TermRow { key: string; term: string; logHam: number; logSpam: number; diff: number; }

export default function ViewTraining({ model }: ViewTrainingProps) {
  const [topN, setTopN] = useState(20);
  const { vocabulary, logPrior, logLikelihood, classCounts, totalDocs } = model;

  const pHam  = Math.exp(logPrior.ham);
  const pSpam = Math.exp(logPrior.spam);

  const rows: TermRow[] = vocabulary
    .map((t) => {
      const logHam  = logLikelihood.ham[t]  ?? 0;
      const logSpam = logLikelihood.spam[t] ?? 0;
      return { key: t, term: t, logHam, logSpam, diff: logSpam - logHam };
    })
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
    .slice(0, topN);

  const maxAbs = Math.max(...rows.map((r) => Math.abs(r.diff)));

  const columns: ColumnsType<TermRow> = [
    { title: "Término", dataIndex: "term", key: "term", width: 140,
      render: (v: string) => <Text code style={{ fontSize: 12 }}>{v}</Text> },
    { title: "log P(t|ham)", dataIndex: "logHam", key: "logHam", align: "right", width: 130,
      render: (v: number) => <Text style={{ ...numericCell, color: COLOR_HAM }}>{v.toFixed(5)}</Text> },
    { title: "log P(t|spam)", dataIndex: "logSpam", key: "logSpam", align: "right", width: 130,
      render: (v: number) => <Text style={{ ...numericCell, color: COLOR_SPAM }}>{v.toFixed(5)}</Text> },
    {
      title: "Diferencia (spam − ham)", dataIndex: "diff", key: "diff",
      render: (v: number) => {
        const pct   = maxAbs > 0 ? Math.round((Math.abs(v) / maxAbs) * 100) : 0;
        const color = v > 0 ? COLOR_SPAM : v < 0 ? COLOR_HAM : COLOR_WARNING;
        return (
          <Space style={{ minWidth: 220 }}>
            <Progress percent={pct} showInfo={false} strokeColor={color}
              size="small" style={{ width: 110, margin: 0 }} />
            <Tag color={v > 0 ? "error" : "success"} style={{ minWidth: 56, textAlign: "center", fontSize: 11 }}>
              {v > 0 ? "→ spam" : "→ ham"}
            </Tag>
            <Text style={{ ...numericCell, color, minWidth: 64 }}>
              {v > 0 ? "+" : ""}{v.toFixed(4)}
            </Text>
          </Space>
        );
      },
    },
  ];

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="middle">
      <Row gutter={16}>
        <Col xs={24} sm={12}>
          <Card size="small" style={{ borderColor: "#b7eb8f" }}
            styles={{ header: { background: "#f6ffed", borderColor: "#b7eb8f" } }}
            title={<Text strong style={{ color: COLOR_HAM }}>P(ham)</Text>}>
            <Progress percent={Math.round(pHam * 100)} strokeColor={COLOR_HAM}
              format={(p) => `${p}%`} />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {classCounts.ham} de {totalDocs} documentos
            </Text>
          </Card>
        </Col>
        <Col xs={24} sm={12}>
          <Card size="small" style={{ borderColor: "#ffa39e" }}
            styles={{ header: { background: "#fff1f0", borderColor: "#ffa39e" } }}
            title={<Text strong style={{ color: COLOR_SPAM }}>P(spam)</Text>}>
            <Progress percent={Math.round(pSpam * 100)} strokeColor={COLOR_SPAM}
              format={(p) => `${p}%`} />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {classCounts.spam} de {totalDocs} documentos
            </Text>
          </Card>
        </Col>
      </Row>
      <Card size="small" title={
        <Space wrap>
          <Text strong>Log-verosimilitudes por término</Text>
          <Select size="small" value={topN} onChange={setTopN} style={{ width: 90 }}
            options={[10,20,50,100].map((n) => ({ value: n, label: `Top ${n}` }))} />
          <Text type="secondary" style={{ fontSize: 12 }}>vocabulario: {vocabulary.length} términos</Text>
        </Space>
      }>
        <Table<TermRow> columns={columns} dataSource={rows} rowKey="key"
          pagination={false} size="small" scroll={{ x: "max-content" }}
          onRow={(row) => ({ style: { backgroundColor: row.diff > 0 ? "#fff1f0" : "#f6ffed" } })} />
      </Card>
    </Space>
  );
}
