import { serveDevelopmentAsset } from '../../../lib/dev-assets';

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return serveDevelopmentAsset('design', (await params).path);
}
