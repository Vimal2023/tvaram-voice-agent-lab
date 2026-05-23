import { NextRequest, NextResponse } from 'next/server';
import { getAllAgents, createAgent, successResponse, errorResponse } from '@/lib/db';

/**
 * GET /api/agents
 * Fetches all agents from the database
 */
export async function GET() {
  try {
    const agents = await getAllAgents();
    const [response, status] = successResponse(agents);
    return NextResponse.json(response, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch agents';
    const [response, status] = errorResponse(message);
    return NextResponse.json(response, { status });
  }
}

/**
 * POST /api/agents
 * Creates a new agent with the provided name and system_prompt
 *
 * Request body:
 * {
 *   "name": "string",
 *   "system_prompt": "string"
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, system_prompt } = body;

    // Validate required fields
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      const [response, status] = errorResponse('Name is required and must be a non-empty string', 400);
      return NextResponse.json(response, { status });
    }

    if (!system_prompt || typeof system_prompt !== 'string' || system_prompt.trim().length === 0) {
      const [response, status] = errorResponse(
        'system_prompt is required and must be a non-empty string',
        400
      );
      return NextResponse.json(response, { status });
    }

    // Create the agent
    const agent = await createAgent(name.trim(), system_prompt.trim());
    const [response, status] = successResponse(agent, 201);
    return NextResponse.json(response, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create agent';
    const [response, status] = errorResponse(message);
    return NextResponse.json(response, { status });
  }
}
