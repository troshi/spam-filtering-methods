import React, { useState } from 'react';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ReadOutlined,
  FunctionOutlined,
  ClusterOutlined,
  RobotOutlined,
} from '@ant-design/icons';
import { Button, Layout, Menu, theme } from 'antd';
import { TFIDFVisualizer } from './components/methods/tf-idf';
import { DifferentialEvolutionVisualizer } from './components/methods/differential-evolution';
import { KMeansVisualizer } from './components/methods/k-means';
import { NaiveBayesVisualizer } from './components/methods/naive-bayes';
import { SpamProvider } from './context/SpamContext';

const { Header, Sider, Content, Footer } = Layout;

/**
 * Renderiza la vista activa según la key del menú.
 * Se usa una función en lugar de un objeto estático para que cada vista
 * se monte solo cuando se selecciona (evita que DE consuma el contexto
 * antes de que TF-IDF haya publicado la matriz).
 */
function ActiveView({ selectedKey }: { selectedKey: string }) {
  switch (selectedKey) {
    case '1': return <TFIDFVisualizer />;
    case '2': return <DifferentialEvolutionVisualizer />;
    case '3': return <KMeansVisualizer />;
    case '4': return <NaiveBayesVisualizer />;
    default:  return <div style={{ padding: '2rem', color: '#9CA3AF' }}>Próximamente…</div>;
  }
}

const App: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [selectedKey, setSelectedKey] = useState('1');

  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const currentYear = new Date().getFullYear();

  return (
    // SpamProvider envuelve toda la app para que TFIDFVisualizer pueda
    // publicar la matriz y DifferentialEvolutionVisualizer consumirla
    <SpamProvider>
    <Layout style={{ height: '100vh' }}>
      <Sider trigger={null} collapsible collapsed={collapsed}>
        <div className="demo-logo-vertical" />
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          onSelect={({ key }) => setSelectedKey(key)}
          items={[
            {
              key: '1',
              icon: <ReadOutlined />,
              label: 'TF-IDF',
            },
            {
              key: '2',
              icon: <FunctionOutlined />,
              label: 'Evolución Diferencial',
            },
            {
              key: '3',
              icon: <ClusterOutlined />,
              label: 'K-Means',
            },
            {
              key: '4',
              icon: <RobotOutlined />,
              label: 'Naive Bayes',
            },
          ]}
        />
      </Sider>

      {/* Layout interno: header + content + footer apilados verticalmente */}
      <Layout style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header style={{ padding: 0, background: colorBgContainer, flexShrink: 0 }}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: '16px', width: 64, height: 64 }}
          />
        </Header>

        {/* overflow: auto permite scroll interno sin que la página entera crezca */}
        <Content
          style={{
            margin: '24px 16px',
            padding: 24,
            flex: 1,
            overflow: 'auto',
            background: colorBgContainer,
            borderRadius: borderRadiusLG,
          }}
        >
          <ActiveView selectedKey={selectedKey} />
        </Content>

        <Footer style={{ textAlign: 'center', flexShrink: 0 }}>
          Spam Filtering Methods Comparative ©{currentYear} Created by Josimar Medina
        </Footer>
      </Layout>
    </Layout>
    </SpamProvider>
  );
};

export default App;

