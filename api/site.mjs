import { servePreview } from '../scripts/preview-reference.mjs';

export const config = { maxDuration: 60 };

export default function handler(req, res) {
  return servePreview(req, res, { publicSite: true });
}
