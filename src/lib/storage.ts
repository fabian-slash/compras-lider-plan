import { get, put } from '@vercel/blob';
import { promises as fs } from 'fs';
import path from 'path';
import seedDataRaw from '@/data/seed-data.json';
import { AppState } from '@/types/app';

const BLOB_PATHNAME = 'state/finanzas-compras-lider-v1.json';
const LOCAL_STATE_PATH = path.join(process.cwd(), 'data', 'local-state.json');

function hasVercelBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function getSeedState(): AppState {
  return structuredClone(seedDataRaw as unknown as AppState);
}

export async function loadAppState(): Promise<{ state: AppState; storageMode: 'vercel-blob' | 'local-file' | 'seed' }> {
  if (hasVercelBlob()) {
    try {
      const result = await get(BLOB_PATHNAME, { access: 'private', useCache: false });
      if (result && result.statusCode === 200 && result.stream) {
        const text = await new Response(result.stream).text();
        const parsed = JSON.parse(text) as AppState;
        return { state: parsed, storageMode: 'vercel-blob' };
      }
      // First run on Vercel Blob: initialize store with seed data
      const initial = { ...getSeedState(), updatedAt: new Date().toISOString() };
      await put(BLOB_PATHNAME, JSON.stringify(initial), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });
      return { state: initial, storageMode: 'vercel-blob' };
    } catch (error) {
      console.error('Error reading Vercel Blob state, falling back:', error);
    }
  }

  // Local development file persistence
  try {
    const raw = await fs.readFile(LOCAL_STATE_PATH, 'utf-8');
    return { state: JSON.parse(raw) as AppState, storageMode: 'local-file' };
  } catch {
    return { state: getSeedState(), storageMode: 'seed' };
  }
}

export async function saveAppState(nextState: AppState): Promise<{ updatedAt: string; storageMode: 'vercel-blob' | 'local-file' }> {
  const updatedAt = new Date().toISOString();
  const payload: AppState = {
    ...nextState,
    updatedAt,
  };

  if (hasVercelBlob()) {
    await put(BLOB_PATHNAME, JSON.stringify(payload), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });
    return { updatedAt, storageMode: 'vercel-blob' };
  }

  await fs.mkdir(path.dirname(LOCAL_STATE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STATE_PATH, JSON.stringify(payload, null, 2), 'utf-8');
  return { updatedAt, storageMode: 'local-file' };
}
