// Minimal ERC-721 read-only client over JSON-RPC.
// No external deps — selectors and ABI decoding are inlined so engineers can
// see the actual mechanics. For production work, prefer viem or ethers.

import type { Chain } from './chains';
import { resolveURI, parseDataUriJSON } from './ipfs';

// Function selectors (first 4 bytes of keccak256 hash of the signature):
//   name()                  -> 0x06fdde03
//   symbol()                -> 0x95d89b41
//   tokenURI(uint256)       -> 0xc87b56dd
//   ownerOf(uint256)        -> 0x6352211e
//   supportsInterface(bytes4)-> 0x01ffc9a7
export const SELECTOR = {
  name: '0x06fdde03',
  symbol: '0x95d89b41',
  tokenURI: '0xc87b56dd',
  ownerOf: '0x6352211e',
  supportsInterface: '0x01ffc9a7',
} as const;

export const INTERFACE_ID = {
  ERC721: '0x80ac58cd',
  ERC721Metadata: '0x5b5e139f',
} as const;

function pad32(hex: string): string {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  return h.padStart(64, '0');
}

function encodeUint256(value: string | bigint): string {
  const v = typeof value === 'bigint' ? value : BigInt(value);
  return pad32(v.toString(16));
}

function encodeBytes4(hex: string): string {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  return h.padEnd(64, '0');
}

function hexToBytes(hex: string): Uint8Array {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

// Decode an ABI-encoded `string` return value. Layout: offset(32) | length(32) | data.
function decodeString(hex: string): string {
  if (!hex || hex === '0x') return '';
  const data = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (data.length < 128) {
    // Some legacy contracts return bytes32 strings instead of dynamic strings.
    const bytes = hexToBytes(data);
    let end = bytes.length;
    while (end > 0 && bytes[end - 1] === 0) end--;
    return new TextDecoder().decode(bytes.slice(0, end));
  }
  const length = parseInt(data.slice(64, 128), 16);
  if (Number.isNaN(length) || length === 0) return '';
  const bytes = hexToBytes(data.slice(128, 128 + length * 2));
  return new TextDecoder().decode(bytes);
}

function decodeAddress(hex: string): string {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  return '0x' + h.slice(-40);
}

function decodeBool(hex: string): boolean {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  return /[1-9a-f]/i.test(h);
}

interface RpcRequest {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params: unknown[];
}

async function rpcOnce<T = string>(url: string, method: string, params: unknown[]): Promise<T> {
  const body: RpcRequest = { jsonrpc: '2.0', id: Date.now(), method, params };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(`${json.error.message ?? 'unknown'}`);
  return json.result as T;
}

// Try the primary URL, then each fallback in order. Returns on first success.
async function rpc<T = string>(urls: string[], method: string, params: unknown[]): Promise<T> {
  let lastErr: unknown;
  for (const url of urls) {
    try {
      return await rpcOnce<T>(url, method, params);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('All RPC endpoints failed');
}

async function ethCall(urls: string[], to: string, data: string): Promise<string> {
  return rpc<string>(urls, 'eth_call', [{ to, data }, 'latest']);
}

export interface NFTMetadata {
  name?: string;
  description?: string;
  image?: string;
  image_url?: string;
  animation_url?: string;
  attributes?: Array<{ trait_type?: string; value: unknown }>;
  external_url?: string;
  [key: string]: unknown;
}

export interface NFTResult {
  chain: Chain;
  contract: string;
  tokenId: string;
  collectionName?: string;
  collectionSymbol?: string;
  owner?: string;
  tokenURI?: string;
  resolvedURI?: string;
  metadata?: NFTMetadata;
  imageURL?: string;
  warnings: string[];
}

export interface FetchOpts {
  rpcUrl?: string;
  ipfsGateway?: string;
  /** AbortSignal for cancellation */
  signal?: AbortSignal;
}

export async function fetchNFT(
  chain: Chain,
  contract: string,
  tokenId: string,
  opts: FetchOpts = {},
): Promise<NFTResult> {
  // If the user supplied an override URL, use only that. Otherwise try
  // chain.rpc, then fall back through chain.fallbacks.
  const rpcUrls = opts.rpcUrl ? [opts.rpcUrl] : [chain.rpc, ...chain.fallbacks];
  const ipfsGateway = opts.ipfsGateway;
  const result: NFTResult = {
    chain,
    contract,
    tokenId,
    warnings: [],
  };

  if (!/^0x[a-fA-F0-9]{40}$/.test(contract)) {
    throw new Error(`Invalid contract address: ${contract}`);
  }
  // Parse tokenId (decimal or 0x-hex). BigInt to support full uint256 range.
  let tokenIdBig: bigint;
  try {
    tokenIdBig = tokenId.startsWith('0x')
      ? BigInt(tokenId)
      : BigInt(tokenId.trim());
  } catch {
    throw new Error(`Invalid tokenId: ${tokenId}`);
  }

  const tokenIdHex = encodeUint256(tokenIdBig);

  // Issue calls in parallel — most RPCs handle this fine.
  const [nameRaw, symbolRaw, tokenURIRaw, ownerRaw] = await Promise.all([
    ethCall(rpcUrls, contract, SELECTOR.name).catch(() => ''),
    ethCall(rpcUrls, contract, SELECTOR.symbol).catch(() => ''),
    ethCall(rpcUrls, contract, SELECTOR.tokenURI + tokenIdHex).catch((e: Error) => {
      result.warnings.push(`tokenURI() failed: ${e.message}`);
      return '';
    }),
    ethCall(rpcUrls, contract, SELECTOR.ownerOf + tokenIdHex).catch((e: Error) => {
      result.warnings.push(`ownerOf() failed: ${e.message}`);
      return '';
    }),
  ]);

  if (nameRaw) result.collectionName = decodeString(nameRaw);
  if (symbolRaw) result.collectionSymbol = decodeString(symbolRaw);
  if (ownerRaw) result.owner = decodeAddress(ownerRaw);

  if (tokenURIRaw && tokenURIRaw !== '0x') {
    const uri = decodeString(tokenURIRaw);
    result.tokenURI = uri;
    result.resolvedURI = resolveURI(uri, { ipfsGateway });

    const metadata = await fetchMetadata(uri, { ipfsGateway, signal: opts.signal });
    if (metadata) {
      result.metadata = metadata;
      const img = (metadata.image ?? metadata.image_url) as string | undefined;
      if (img) {
        result.imageURL = resolveURI(img, { ipfsGateway });
      } else {
        result.warnings.push('Metadata has no image / image_url field.');
      }
    } else {
      result.warnings.push('Could not load or parse token metadata.');
    }
  } else {
    result.warnings.push('Contract returned no tokenURI — likely not ERC-721 metadata compliant.');
  }

  return result;
}

async function fetchMetadata(
  uri: string,
  opts: { ipfsGateway?: string; signal?: AbortSignal },
): Promise<NFTMetadata | null> {
  const inline = parseDataUriJSON(uri);
  if (inline) return inline as NFTMetadata;

  const url = resolveURI(uri, { ipfsGateway: opts.ipfsGateway });
  if (!url || url.startsWith('data:')) return null;

  try {
    const res = await fetch(url, { signal: opts.signal });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') ?? '';
    if (ct.includes('json') || ct === '') {
      return (await res.json()) as NFTMetadata;
    }
    // Some gateways serve octet-stream — try parsing as JSON anyway.
    const text = await res.text();
    try {
      return JSON.parse(text) as NFTMetadata;
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}

export async function supportsERC721(chain: Chain, contract: string, rpcUrl?: string): Promise<boolean> {
  const data = SELECTOR.supportsInterface + encodeBytes4(INTERFACE_ID.ERC721);
  const urls = rpcUrl ? [rpcUrl] : [chain.rpc, ...chain.fallbacks];
  const res = await ethCall(urls, contract, data).catch(() => '0x');
  return decodeBool(res);
}

// Exported for the spec page so we can show the same encoding the viewer uses.
export const _internal = { encodeUint256, decodeString, decodeAddress, pad32 };
