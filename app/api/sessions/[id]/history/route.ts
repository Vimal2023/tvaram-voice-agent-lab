import { NextRequest, NextResponse } from 'next/server';
import { getSessionById, getInteractionLogsBySessionId, successResponse, errorResponse } from '@/lib/db';

/**
 * GET /api/sessions/[id]/history
 * Fetches all interaction logs for a specific session
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: sessionId } = await params;

    // Validate session exists
    const session = await getSessionById(sessionId);
    if (!session) {
      const [response, status] = errorResponse('Session not found', 404);
      return NextResponse.json(response, { status });
    }

    // Fetch interaction logs
    const logs = await getInteractionLogsBySessionId(sessionId);

    // Calculate session statistics
    const userMessages = logs.filter((log: any) => log.role === 'user').length;
    const agentMessages = logs.filter((log: any) => log.role === 'agent').length;
    const latencies = logs.map((log: any) => log.latency_ms);
    const averageLatency =
      latencies.length > 0 ? Math.round(latencies.reduce((a: number, b: number) => a + b, 0) / latencies.length) : 0;
    const maxLatency = latencies.length > 0 ? Math.max(...latencies) : 0;

    const [response, status] = successResponse({
      session,
      logs,
      statistics: {
        totalInteractions: logs.length,
        userMessages,
        agentMessages,
        averageLatencyMs: averageLatency,
        maxLatencyMs: maxLatency,
      },
    });
    return NextResponse.json(response, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch session history';
    const [response, status] = errorResponse(message);
    return NextResponse.json(response, { status });
  }
}
