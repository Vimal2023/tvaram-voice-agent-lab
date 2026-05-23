import { NextRequest, NextResponse } from 'next/server';
import { getSessionsByAgentId, getAgentById, createSession, successResponse, errorResponse } from '@/lib/db';

/**
 * GET /api/agents/[id]/sessions
 * Fetches all sessions for a specific agent
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: agentId } = await params;

    // Validate agent exists
    const agent = await getAgentById(agentId);
    if (!agent) {
      const [response, status] = errorResponse('Agent not found', 404);
      return NextResponse.json(response, { status });
    }

    // Fetch sessions
    const sessions = await getSessionsByAgentId(agentId);
    const [response, status] = successResponse({
      agent,
      sessions,
      sessionCount: sessions.length,
    });
    return NextResponse.json(response, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch sessions';
    const [response, status] = errorResponse(message);
    return NextResponse.json(response, { status });
  }
}

/**
 * POST /api/agents/[id]/sessions
 * Creates a new session for a specific agent
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: agentId } = await params;

    // Validate agent exists
    const agent = await getAgentById(agentId);
    if (!agent) {
      const [response, status] = errorResponse('Agent not found', 404);
      return NextResponse.json(response, { status });
    }

    // Create session
    const session = await createSession(agentId);
    const [response, status] = successResponse(session, 201);
    return NextResponse.json(response, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create session';
    const [response, status] = errorResponse(message);
    return NextResponse.json(response, { status });
  }
}
