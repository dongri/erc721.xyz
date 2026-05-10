#!/usr/bin/env node
// Downloads representative NFT images for the /history page and saves them to
// public/images/history/. Run with `npm run fetch:history-images`.
//
// Self-contained — no project imports — so it can run standalone.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
const execFile = promisify(execFileCb);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'images', 'history');

const RPC_ENDPOINTS = [
  'https://ethereum-rpc.publicnode.com',
  'https://cloudflare-eth.com',
  'https://rpc.flashbots.net',
];

const IPFS_GATEWAYS = [
  'https://ipfs.io/ipfs/',
  'https://cloudflare-ipfs.com/ipfs/',
  'https://nftstorage.link/ipfs/',
  'https://gateway.pinata.cloud/ipfs/',
];

// Pick the most recognisable / representative tokenId for each collection.
// `directImage` is a fallback for collections whose on-chain `tokenURI()`
// reverts or otherwise can't be resolved (e.g. CryptoKitties skipped the
// metadata extension entirely).
const COLLECTIONS = [
  { slug: 'cryptopunks',   label: 'CryptoPunk #7804',     contract: '0xb47e3cd837dDF8e4c57F05d70Ab865de6e193BBB', tokenId: '7804',
    directImage: 'https://www.larvalabs.com/cryptopunks/cryptopunk7804.png' },
  { slug: 'cryptokitties', label: 'CryptoKitties #1',     contract: '0x06012c8cf97BEaD5deAe237070F9587f8E7A266d', tokenId: '1',
    directImage: 'https://img.cryptokitties.co/0x06012c8cf97bead5deae237070f9587f8e7a266d/1.png' },
  { slug: 'squiggle',      label: 'Chromie Squiggle #0',  contract: '0x059EDD72Cd353dF5106D2B9cC5ab83a52287aC3a', tokenId: '0' },
  { slug: 'bayc',          label: 'BAYC #1',              contract: '0xBC4CA0EdA7647A8aB7C2061c2E118A18a936f13D', tokenId: '1' },
  { slug: 'mayc',          label: 'MAYC #1',              contract: '0x60E4d786628Fea6478F785A6d7e704777c86a7c6', tokenId: '1' },
  { slug: 'wow',           label: 'World of Women #1',    contract: '0xe785E82358879F061BC3dcAC6f0444462D4b5330', tokenId: '1' },
  { slug: 'doodles',       label: 'Doodles #1',           contract: '0x8a90CAb2b38dba80c64b7734e58Ee1dB38B8992e', tokenId: '1' },
  { slug: 'clonex',        label: 'CloneX #1',            contract: '0x49cF6f5d44E70224e2E23fDcdd2C053F30aDA28B', tokenId: '1' },
  { slug: 'pudgy',         label: 'Pudgy Penguins #1',    contract: '0xBd3531dA5CF5857e7CfAA92426877b022e612cf8', tokenId: '1' },
  { slug: 'azuki',         label: 'Azuki #1',             contract: '0xED5AF388653567Af2F388E6224dC7C4b3241C544', tokenId: '1' },
  { slug: 'moonbirds',     label: 'Moonbirds #1',         contract: '0x23581767a106ae21c074b2276D25e5C3e136a68b', tokenId: '1' },
  { slug: 'otherdeed',     label: 'Otherdeed #1',         contract: '0x34d85c9CDeB23FA97cb08333b511ac86E1C4E258', tokenId: '1' },
  { slug: 'milady',        label: 'Milady #1',            contract: '0x5Af0D9827E0c53E4799BB226655A1de152A425a5', tokenId: '1' },
];

function pad32(hex) {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  return h.padStart(64, '0');
}

function encodeTokenId(value) {
  return pad32(BigInt(value).toString(16));
}

async function ethCall(to, data) {
  let lastErr;
  for (const url of RPC_ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0', id: 1, method: 'eth_call',
          params: [{ to, data }, 'latest'],
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.error) throw new Error(json.error.message);
      return json.result;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

function decodeString(hex) {
  if (!hex || hex === '0x') return '';
  const data = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (data.length < 128) return '';
  const length = parseInt(data.slice(64, 128), 16);
  if (!length) return '';
  const bytes = Buffer.from(data.slice(128, 128 + length * 2), 'hex');
  return bytes.toString('utf8');
}

function resolveUri(uri, gateway) {
  if (uri.startsWith('data:')) return uri;
  if (uri.startsWith('http://') || uri.startsWith('https://')) return uri;
  if (uri.startsWith('ipfs://')) {
    let p = uri.slice('ipfs://'.length);
    if (p.startsWith('ipfs/')) p = p.slice(5);
    return gateway + p;
  }
  if (uri.startsWith('ar://')) return 'https://arweave.net/' + uri.slice('ar://'.length);
  return uri;
}

function parseDataUri(uri) {
  if (!uri.startsWith('data:')) return null;
  const comma = uri.indexOf(',');
  if (comma < 0) return null;
  const meta = uri.slice(5, comma);
  const payload = uri.slice(comma + 1);
  return { meta, payload };
}

function parseDataUriJson(uri) {
  const parsed = parseDataUri(uri);
  if (!parsed || !parsed.meta.includes('json')) return null;
  const txt = parsed.meta.includes('base64')
    ? Buffer.from(parsed.payload, 'base64').toString('utf8')
    : decodeURIComponent(parsed.payload);
  return JSON.parse(txt);
}

async function fetchWithFallback(uri) {
  let lastErr;
  if (uri.startsWith('ipfs://')) {
    for (const gw of IPFS_GATEWAYS) {
      try {
        const url = resolveUri(uri, gw);
        const res = await fetch(url, {
          headers: FETCH_HEADERS,
          signal: AbortSignal.timeout(45000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res;
      } catch (e) {
        lastErr = e;
        console.log(`    gateway ${gw} failed: ${e.message}`);
      }
    }
    throw lastErr;
  }
  const res = await fetch(uri, {
    headers: FETCH_HEADERS,
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

function extFromContentType(ct) {
  if (!ct) return '.bin';
  ct = ct.toLowerCase();
  if (ct.includes('png')) return '.png';
  if (ct.includes('jpeg') || ct.includes('jpg')) return '.jpg';
  if (ct.includes('gif')) return '.gif';
  if (ct.includes('webp')) return '.webp';
  if (ct.includes('svg')) return '.svg';
  if (ct.includes('bmp')) return '.bmp';
  return '.bin';
}

// Some NFT APIs (cryptokitties, etc.) reject non-browser User-Agents via WAF rules,
// so we masquerade as a recent Chrome on macOS. This script only runs locally
// during builds, never from a user's browser.
const FETCH_HEADERS = {
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
  'accept': 'application/json, image/*;q=0.9, */*;q=0.5',
};

async function downloadOne(c) {
  console.log(`\n[${c.slug}] ${c.label} — ${c.contract} #${c.tokenId}`);

  // Try the standard ERC-721 metadata path first. Fall back to directImage
  // if the contract reverts (e.g. CryptoKitties).
  const callData = '0xc87b56dd' + encodeTokenId(c.tokenId);
  let uri = '';
  try {
    const raw = await ethCall(c.contract, callData);
    uri = decodeString(raw);
  } catch (e) {
    console.log(`  tokenURI() reverted: ${e.message}`);
  }

  if (!uri) {
    if (!c.directImage) throw new Error('tokenURI failed and no directImage fallback');
    console.log(`  using directImage fallback: ${c.directImage}`);
    return await saveImage(c, c.directImage);
  }
  console.log(`  tokenURI: ${uri.length > 100 ? uri.slice(0, 97) + '...' : uri}`);

  // Resolve metadata.
  let meta;
  const inline = parseDataUriJson(uri);
  if (inline) {
    meta = inline;
  } else {
    const res = await fetchWithFallback(uri);
    const text = await res.text();
    try {
      meta = JSON.parse(text);
    } catch {
      throw new Error('metadata is not JSON');
    }
  }

  const imageUri = meta.image || meta.image_url || meta.image_data;
  if (!imageUri) throw new Error('no image field in metadata');
  console.log(`  image: ${imageUri.length > 100 ? imageUri.slice(0, 97) + '...' : imageUri}`);

  return await saveImage(c, imageUri, meta);
}

async function saveImage(c, imageUri, meta = null) {
  // Inline data URI for the image (e.g. on-chain SVG, BMP).
  const dataPart = parseDataUri(imageUri);
  if (dataPart) {
    const isSvg = dataPart.meta.includes('svg');
    const ext = isSvg ? '.svg' : extFromContentType(dataPart.meta);
    const buf = dataPart.meta.includes('base64')
      ? Buffer.from(dataPart.payload, 'base64')
      : Buffer.from(decodeURIComponent(dataPart.payload), 'utf8');
    return await writeAndNormalize(c.slug, ext, buf, `inline ${ext}`);
  }

  // Raw image_data field with no `image` URI (rare).
  if (meta && typeof meta.image_data === 'string' && !meta.image) {
    const buf = Buffer.from(meta.image_data, 'utf8');
    return await writeAndNormalize(c.slug, '.svg', buf, 'raw image_data');
  }

  // Fetch from URL.
  const res = await fetchWithFallback(imageUri);
  const ct = res.headers.get('content-type') || '';
  const ext = extFromContentType(ct);
  const buf = Buffer.from(await res.arrayBuffer());
  return await writeAndNormalize(c.slug, ext, buf, ct);
}

// Save the buffer; if it's a BMP, convert to PNG via macOS `sips` so the
// served file is smaller and more web-friendly. Returns the final filename.
async function writeAndNormalize(slug, ext, buf, sourceDesc) {
  const filename = slug + ext;
  const fullPath = path.join(OUT_DIR, filename);
  await fs.writeFile(fullPath, buf);
  console.log(`  saved: ${filename} (${buf.length} bytes, ${sourceDesc})`);

  if (ext === '.bmp') {
    try {
      const pngPath = path.join(OUT_DIR, slug + '.png');
      await execFile('sips', ['-s', 'format', 'png', fullPath, '--out', pngPath]);
      const pngSize = (await fs.stat(pngPath)).size;
      await fs.unlink(fullPath);
      console.log(`  converted: ${slug}.png (${pngSize} bytes, via sips)`);
      return slug + '.png';
    } catch (e) {
      console.log(`  bmp→png conversion failed (${e.message}); keeping .bmp`);
    }
  }
  return filename;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  console.log(`output dir: ${OUT_DIR}`);

  const results = {};
  for (const c of COLLECTIONS) {
    try {
      results[c.slug] = await downloadOne(c);
    } catch (e) {
      console.error(`  ✖ ${c.slug} FAILED: ${e.message}`);
      results[c.slug] = null;
    }
    // Be polite to public gateways.
    await new Promise((r) => setTimeout(r, 600));
  }

  console.log('\n=== summary ===');
  let ok = 0, fail = 0;
  for (const [slug, file] of Object.entries(results)) {
    if (file) {
      console.log(`  ✓ ${slug.padEnd(15)} → ${file}`);
      ok++;
    } else {
      console.log(`  ✖ ${slug.padEnd(15)} FAILED`);
      fail++;
    }
  }
  console.log(`\n${ok} succeeded, ${fail} failed.`);
  if (fail > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
