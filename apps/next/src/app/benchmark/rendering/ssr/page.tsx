import type { Metadata } from 'next';
import ShowcaseModeApp from '../../../../components/mode-benchmark/ShowcaseModeApp';
import { datasetVersion } from '../../../../lib/env';
import { serverApi } from '../../../../lib/server-api';
import '@nir3/styles/mode-benchmark.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Next.js SSR с гидратацией — NIR3 Benchmark',
  description: 'Контролируемый SSR-режим витрины',
};

export default async function RenderingSsr() {
  const initialData = await serverApi.getShowcase('motor-oils', {
    page: 1,
    pageSize: 24,
    sort: 'price-asc',
    quality: [],
    viscosity: [],
    brand: [],
  });
  return (
    <ShowcaseModeApp initialData={initialData} expectedDatasetVersion={datasetVersion} mode="ssr" />
  );
}
