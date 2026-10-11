export type BenchmarkApiErrorCode =
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE'
  | 'NETWORK_ERROR'
  | 'ABORTED'
  | 'TIMEOUT'
  | 'DATASET_VERSION_MISMATCH';

export class BenchmarkApiError extends Error {
  constructor(
    public readonly code: BenchmarkApiErrorCode,
    message: string,
    public readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'BenchmarkApiError';
  }
}
