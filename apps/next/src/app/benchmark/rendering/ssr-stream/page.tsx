import type { Metadata } from 'next';
import { Suspense } from 'react';
import ShowcaseModeApp from '../../../../components/mode-benchmark/ShowcaseModeApp';
import ShowcaseSkeleton from '../../../../components/mode-benchmark/ShowcaseSkeleton';
import { datasetVersion } from '../../../../lib/env';
import { serverApi } from '../../../../lib/server-api';
import '@nir3/styles/mode-benchmark.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Next.js потоковый SSR с гидратацией — NIR3 Benchmark',
  description: 'Контролируемый режим потокового SSR витрины',
};

// The response starts with the skeleton; the showcase follows in the same response.
export default function RenderingSsrStream() {
  return (
    <Suspense fallback={<ShowcaseSkeleton mode="ssr-stream" />}>
      <StreamedShowcase />
    </Suspense>
  );
}

async function StreamedShowcase() {
  const initialData = await serverApi.getShowcase('motor-oils', {
    page: 1,
    pageSize: 24,
    sort: 'price-asc',
    quality: [],
    viscosity: [],
    brand: [],
  });
  return (
    <ShowcaseModeApp
      initialData={initialData}
      expectedDatasetVersion={datasetVersion}
      mode="ssr-stream"
    />
  );
}
