// Resolves NFT URI schemes (ipfs://, ar://, data:, http(s)) to a fetchable URL.
// Public gateways are used by default; users can override via the viewer UI.

const DEFAULT_IPFS = 'https://ipfs.io/ipfs/';
const DEFAULT_ARWEAVE = 'https://arweave.net/';

export interface ResolveOpts {
  ipfsGateway?: string;
}

export function resolveURI(uri: string, opts: ResolveOpts = {}): string {
  if (!uri) return uri;
  const gateway = (opts.ipfsGateway ?? DEFAULT_IPFS).replace(/\/?$/, '/');

  if (uri.startsWith('data:')) return uri;
  if (uri.startsWith('http://') || uri.startsWith('https://')) return uri;

  if (uri.startsWith('ipfs://')) {
    let path = uri.slice('ipfs://'.length);
    if (path.startsWith('ipfs/')) path = path.slice(5);
    return gateway + path;
  }
  // bare CID (rare)
  if (/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|baf[0-9a-z]{20,})/i.test(uri)) {
    return gateway + uri;
  }

  if (uri.startsWith('ar://')) {
    return DEFAULT_ARWEAVE + uri.slice('ar://'.length);
  }

  return uri;
}

// Some metadata contains base64-encoded JSON or SVG. Returns parsed JSON if data URI is JSON, else null.
export function parseDataUriJSON(uri: string): unknown | null {
  if (!uri.startsWith('data:')) return null;
  const comma = uri.indexOf(',');
  if (comma < 0) return null;
  const meta = uri.slice(5, comma);
  const payload = uri.slice(comma + 1);
  if (!meta.includes('application/json') && !meta.includes('json')) return null;
  try {
    const decoded = meta.includes('base64')
      ? atob(payload)
      : decodeURIComponent(payload);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}
