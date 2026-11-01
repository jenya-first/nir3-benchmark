import type { Metadata } from 'next';
import { getBuildShowcasePage } from '@nir3/fixtures';
import ShowcaseModeApp from '../../../../components/mode-benchmark/ShowcaseModeApp';
import { datasetVersion } from '../../../../lib/env';
import '@nir3/styles/mode-benchmark.css';

export const dynamic = 'force-static';
export const metadata: Metadata = {
  title: 'Next.js SSG с гидратацией — NIR3 Benchmark',
  description: 'Контролируемый SSG-режим витрины',
};

export default function RenderingSsg() {
  return (
    <ShowcaseModeApp
      initialData={getBuildShowcasePage(datasetVersion)}
      expectedDatasetVersion={datasetVersion}
      mode="ssg"
    />
  );
}
