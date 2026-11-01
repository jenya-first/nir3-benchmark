import { serveDevelopmentAsset } from '../../../lib/dev-assets';

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return serveDevelopmentAsset('generated', (await params).path);
}
