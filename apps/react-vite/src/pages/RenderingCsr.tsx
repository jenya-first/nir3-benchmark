import Layout from '../components/Layout';
import ShowcaseModeApp from '../components/ShowcaseModeApp';

export default function RenderingCsr() {
  return (
    <Layout
      title="React + Vite CSR — NIR3 Benchmark"
      description="Контролируемый CSR-режим витрины"
      pageId="mode-benchmark"
    >
      <ShowcaseModeApp
        initialData={null}
        expectedDatasetVersion={import.meta.env.VITE_DATASET_VERSION ?? '1.0.1'}
        mode="csr"
      />
    </Layout>
  );
}
