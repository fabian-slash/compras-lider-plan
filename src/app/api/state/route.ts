import { NextResponse, connection } from 'next/server';
import { metric } from '@vercel/functions';
import { loadAppState, saveAppState } from '@/lib/storage';
import { AppState } from '@/types/app';

export async function GET() {
  await connection();
  const startedAt = performance.now();
  try {
    const { state, storageMode } = await loadAppState();
    metric('app_state.loaded', 1, { outcome: 'success', storage: storageMode });
    return NextResponse.json({ ok: true, state, storageMode });
  } catch (error) {
    metric('app_state.loaded', 1, { outcome: 'error' });
    console.error('GET /api/state failed:', error);
    return NextResponse.json({ ok: false, error: 'No se pudo cargar el estado' }, { status: 500 });
  } finally {
    metric('app_state.load_duration_ms', performance.now() - startedAt);
  }
}

export async function PUT(request: Request) {
  const startedAt = performance.now();
  try {
    const body = (await request.json()) as { state?: AppState };
    if (!body?.state || !Array.isArray(body.state.catalog) || !Array.isArray(body.state.activeCart)) {
      metric('app_state.saved', 1, { outcome: 'invalid' });
      return NextResponse.json({ ok: false, error: 'Formato de estado inválido' }, { status: 400 });
    }
    const { updatedAt, storageMode } = await saveAppState(body.state);
    metric('app_state.saved', 1, { outcome: 'success', storage: storageMode });
    return NextResponse.json({ ok: true, updatedAt, storageMode });
  } catch (error) {
    metric('app_state.saved', 1, { outcome: 'error' });
    console.error('PUT /api/state failed:', error);
    return NextResponse.json({ ok: false, error: 'No se pudo guardar el estado' }, { status: 500 });
  } finally {
    metric('app_state.save_duration_ms', performance.now() - startedAt);
  }
}
