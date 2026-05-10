export interface Chain {
  id: number;
  key: string;
  name: string;
  shortName: string;
  /** Primary RPC endpoint, used as the "rpc" header in the UI. */
  rpc: string;
  /** Fallback RPC endpoints, tried in order if the primary fails. */
  fallbacks: string[];
  explorer: string;
  explorerToken: (addr: string, id: string) => string;
}

export const CHAINS: Chain[] = [
  {
    id: 1,
    key: 'ethereum',
    name: 'Ethereum',
    shortName: 'ETH',
    rpc: 'https://ethereum-rpc.publicnode.com',
    fallbacks: ['https://cloudflare-eth.com', 'https://rpc.flashbots.net'],
    explorer: 'https://etherscan.io',
    explorerToken: (a, i) => `https://etherscan.io/token/${a}?a=${i}`,
  },
  {
    id: 137,
    key: 'polygon',
    name: 'Polygon',
    shortName: 'MATIC',
    rpc: 'https://polygon-bor-rpc.publicnode.com',
    fallbacks: ['https://polygon-rpc.com'],
    explorer: 'https://polygonscan.com',
    explorerToken: (a, i) => `https://polygonscan.com/token/${a}?a=${i}`,
  },
  {
    id: 8453,
    key: 'base',
    name: 'Base',
    shortName: 'BASE',
    rpc: 'https://base-rpc.publicnode.com',
    fallbacks: ['https://mainnet.base.org'],
    explorer: 'https://basescan.org',
    explorerToken: (a, i) => `https://basescan.org/token/${a}?a=${i}`,
  },
  {
    id: 42161,
    key: 'arbitrum',
    name: 'Arbitrum One',
    shortName: 'ARB',
    rpc: 'https://arbitrum-one-rpc.publicnode.com',
    fallbacks: ['https://arb1.arbitrum.io/rpc'],
    explorer: 'https://arbiscan.io',
    explorerToken: (a, i) => `https://arbiscan.io/token/${a}?a=${i}`,
  },
];

export const CHAIN_BY_KEY: Record<string, Chain> = Object.fromEntries(
  CHAINS.map((c) => [c.key, c]),
);
