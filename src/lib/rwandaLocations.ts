import { useEffect, useState } from 'react';

/**
 * Rwanda administrative divisions: Province › District › Sector › Cell › Village.
 *
 * The tree lives in src/data/rwandaLocations.json (names only, ~58 KB gzipped).
 * Regenerate it from the official geojson with `node scripts/buildRwandaLocations.js`
 * in backend/. It is loaded on first use, so it never weighs on the first page load.
 */
export type RwandaLocationTree = Record<string, Record<string, Record<string, Record<string, string[]>>>>;

export interface RwandaAddress {
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
}

export const RWANDA_LEVELS = ['province', 'district', 'sector', 'cell', 'village'] as const;
export type RwandaLevel = (typeof RWANDA_LEVELS)[number];

let treePromise: Promise<RwandaLocationTree> | null = null;

export const loadRwandaLocations = (): Promise<RwandaLocationTree> => {
  if (!treePromise) {
    treePromise = import('../data/rwandaLocations.json')
      .then((module) => (module.default ?? module) as RwandaLocationTree)
      .catch((error) => {
        treePromise = null; // allow a retry
        throw error;
      });
  }
  return treePromise;
};

export function useRwandaLocations() {
  const [tree, setTree] = useState<RwandaLocationTree | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadRwandaLocations()
      .then((data) => alive && setTree(data))
      .catch(() => alive && setError('Could not load Rwanda locations. Check your connection and reload.'));
    return () => {
      alive = false;
    };
  }, []);

  return { tree, loading: !tree && !error, error };
}

/** The options available at one level, given the levels above it. */
export function rwandaOptions(tree: RwandaLocationTree | null, level: RwandaLevel, address: Partial<RwandaAddress>): string[] {
  if (!tree) return [];
  const { province = '', district = '', sector = '', cell = '' } = address;
  switch (level) {
    case 'province':
      return Object.keys(tree);
    case 'district':
      return province ? Object.keys(tree[province] || {}) : [];
    case 'sector':
      return province && district ? Object.keys(tree[province]?.[district] || {}) : [];
    case 'cell':
      return province && district && sector ? Object.keys(tree[province]?.[district]?.[sector] || {}) : [];
    case 'village':
      return province && district && sector && cell ? tree[province]?.[district]?.[sector]?.[cell] || [] : [];
  }
}

/** Sets one level and clears every level below it. */
export function setRwandaLevel<T extends Partial<RwandaAddress>>(address: T, level: RwandaLevel, value: string): T {
  const next = { ...address, [level]: value };
  for (const lower of RWANDA_LEVELS.slice(RWANDA_LEVELS.indexOf(level) + 1)) {
    next[lower] = '';
  }
  return next;
}

/** True when every level is filled and each value exists under its parent. */
export function isCompleteRwandaAddress(tree: RwandaLocationTree | null, address: Partial<RwandaAddress>): boolean {
  if (!tree) return false;
  return RWANDA_LEVELS.every((level) => {
    const value = address[level];
    return Boolean(value) && rwandaOptions(tree, level, address).includes(value as string);
  });
}
