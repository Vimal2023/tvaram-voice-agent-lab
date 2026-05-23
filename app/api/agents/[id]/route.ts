import { NextRequest, NextResponse } from 'next/server';
import { updateAgent, deleteAgent, successResponse, errorResponse } from '@/lib/db';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const body = await request.json();
    const { name, system_prompt } = body;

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

    const agent = await updateAgent(id, name.trim(), system_prompt.trim());
    const [response, status] = successResponse(agent);
    return NextResponse.json(response, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update agent';
    const [response, status] = errorResponse(message);
    return NextResponse.json(response, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    await deleteAgent(id);
    const [response, status] = successResponse({ deleted: true });
    return NextResponse.json(response, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete agent';
    const [response, status] = errorResponse(message);
    return NextResponse.json(response, { status });
  }
}
