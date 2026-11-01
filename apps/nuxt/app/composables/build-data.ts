type Fixtures = typeof import('@nir3/fixtures');

// Build-time fixtures for prerendered pages. Only the server branch imports them; in the browser
// the prerendered payload supplies the data, so fixtures never reach browser bundles.
export function useBuildData<T>(
  key: string,
  select: (fixtures: Fixtures, datasetVersion: string) => T,
) {
  const { datasetVersion } = useRuntimeConfig().public;
  return useAsyncData(key, async () => {
    if (!import.meta.server) throw createError({ statusCode: 500, message: 'Missing build data' });
    return select(await import('@nir3/fixtures'), datasetVersion);
  });
}
