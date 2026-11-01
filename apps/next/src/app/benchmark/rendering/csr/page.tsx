import type { Metadata } from 'next';
import ShowcaseModeCsr from '../../../../components/mode-benchmark/ShowcaseModeCsr';
import { datasetVersion } from '../../../../lib/env';
import '@nir3/styles/mode-benchmark.css';

export const dynamic = 'force-static';
export const metadata: Metadata = {
  title: 'Next.js CSR — NIR3 Benchmark',
  description: 'Контролируемый CSR-режим витрины',
};

export default function RenderingCsr() {
  return <ShowcaseModeCsr expectedDatasetVersion={datasetVersion} />;
}
