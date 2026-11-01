'use client';

import dynamic from 'next/dynamic';
import ShowcaseSkeleton from './ShowcaseSkeleton';

// The CSR boundary: the server renders only the skeleton, the browser loads the app and its data.
const ShowcaseModeApp = dynamic(() => import('./ShowcaseModeApp'), {
  ssr: false,
  loading: () => <ShowcaseSkeleton mode="csr" />,
});

export default function ShowcaseModeCsr({
  expectedDatasetVersion,
}: {
  expectedDatasetVersion: string;
}) {
  return (
    <ShowcaseModeApp
      initialData={null}
      expectedDatasetVersion={expectedDatasetVersion}
      mode="csr"
    />
  );
}
