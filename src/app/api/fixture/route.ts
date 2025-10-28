// File: src/app/api/fixture/route.ts
import { promises as fs } from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';

const dataFilePath = path.join(process.cwd(), 'src/data/fixtures.json');

export async function POST(request: Request) {
  try {
    const body = await request.json();
    await fs.mkdir(path.dirname(dataFilePath), { recursive: true });
    await fs.writeFile(dataFilePath, JSON.stringify(body, null, 2));
    return NextResponse.json({ success: true, message: 'Fixture saved' });
  } catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return NextResponse.json({ success: false, error: message }, { status: 500 });
}

}

export async function GET() {
  try {
    const data = await fs.readFile(dataFilePath, 'utf-8');
    const fixture = JSON.parse(data);
    return NextResponse.json({ success: true, fixture });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Fixture not found' }, { status: 404 });
  }
}
