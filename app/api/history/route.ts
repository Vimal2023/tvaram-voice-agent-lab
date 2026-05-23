import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET() {
  try {
    const sessions = await prisma.session.findMany({
      orderBy: { started_at: 'desc' },
      include: {
        agent: true,
        interaction_logs: {
          orderBy: { created_at: 'asc' }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: sessions
    });
  } catch (error) {
    console.error("Prisma error in GET /api/history:", error);
    const message = error instanceof Error ? error.message : 'Failed to fetch history';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
