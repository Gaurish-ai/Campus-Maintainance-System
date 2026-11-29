import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureApplicationStateTable, getDatabase } from '@/lib/database';
import {
  INITIAL_ASSETS,
  INITIAL_COMPLAINTS,
  INITIAL_INCIDENTS,
  INITIAL_OPTIMIZATION_RECOMMENDATIONS,
} from '@/lib/mock-data/benchmark-data';

export const dynamic = 'force-dynamic';

const STATE_KEY = 'shared-campus-state';
const INITIAL_STATE = {
  complaints: INITIAL_COMPLAINTS,
  incidents: INITIAL_INCIDENTS,
  assets: INITIAL_ASSETS,
  optimizationItems: INITIAL_OPTIMIZATION_RECOMMENDATIONS,
  constraints: {
    available_technicians: 6,
    available_labor_hours: 240,
    total_budget: 75000,
    target_safety_coverage: 95,
  },
  triageMode: 'AI_PRIORITY',
};

function isValidState(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;

  const state = value as Record<string, unknown>;
  return Array.isArray(state.complaints) && Array.isArray(state.incidents);
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const sql = getDatabase();

  if (!sql) {
    return NextResponse.json({ success: true, configured: false, state: null });
  }

  try {
    await ensureApplicationStateTable(sql);
    const rows = await sql`SELECT data, updated_at FROM campusmi_application_state WHERE state_key = ${STATE_KEY}`;
    const record = rows[0];

    if (!record) {
      const serializedState = JSON.stringify(INITIAL_STATE);
      await sql`
        INSERT INTO campusmi_application_state (state_key, data, updated_at)
        VALUES (${STATE_KEY}, ${serializedState}::jsonb, NOW())
        ON CONFLICT (state_key) DO NOTHING
      `;
    }

    return NextResponse.json({
      success: true,
      configured: true,
      state: record?.data ?? INITIAL_STATE,
      updatedAt: record?.updated_at ?? null,
    });
  } catch (error) {
    console.error('Unable to read shared application state:', error);
    return NextResponse.json({ success: false, error: 'Unable to read database state.' }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const sql = getDatabase();

  if (!sql) {
    return NextResponse.json(
      { success: false, configured: false, error: 'Database is not configured.' },
      { status: 503 }
    );
  }

  try {
    const state: unknown = await request.json();

    if (!isValidState(state)) {
      return NextResponse.json(
        { success: false, error: 'Invalid application state.' },
        { status: 400 }
      );
    }

    await ensureApplicationStateTable(sql);
    const serializedState = JSON.stringify(state);

    await sql`
      INSERT INTO campusmi_application_state (state_key, data, updated_at)
      VALUES (${STATE_KEY}, ${serializedState}::jsonb, NOW())
      ON CONFLICT (state_key)
      DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unable to save shared application state:', error);
    return NextResponse.json({ success: false, error: 'Unable to save database state.' }, { status: 503 });
  }
}
