import { NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';
export const dynamic = 'force-static';
export const revalidate = 86400;

export async function GET() {
  try {
    const file = path.join(process.cwd(), 'data', 'forrsa_skill_taxonomy.json');
    const raw = await readFile(file, 'utf8');
    const taxonomy = JSON.parse(raw);
    return NextResponse.json(taxonomy, {
      headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' }
    });
  } catch (error) {
    return NextResponse.json({ error: 'Skill catalogue is temporarily unavailable.' }, { status: 503 });
  }
}
