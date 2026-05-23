import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { streamGroqResponse, getElapsedMs, GROQ_CONFIG } from '@/lib/groq';

/**
 * POST /api/chat
 * Core LLM pipeline for voice agent interactions with streaming response
 *
 * Request body:
 * {
 *   "agent_id": "string (UUID)",
 *   "session_id": "string (UUID)",
 *   "user_message": "string"
 * }
 *
 * Returns:
 * - Streaming response with text/event-stream MIME type
 * - Each chunk is a JSON object: { "type": "chunk", "content": "text" }
 * - Final chunk: { "type": "done", "latency_ms": number, "total_tokens": number }
 * - Error chunk: { "type": "error", "error": "message" }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { agent_id, session_id, user_message } = body;

    // Validate required fields
    if (!agent_id || typeof agent_id !== 'string') {
      return NextResponse.json(
        { success: false, error: 'agent_id is required and must be a string' },
        { status: 400 }
      );
    }

    if (!session_id || typeof session_id !== 'string') {
      return NextResponse.json(
        { success: false, error: 'session_id is required and must be a string' },
        { status: 400 }
      );
    }

    if (!user_message || typeof user_message !== 'string') {
      return NextResponse.json(
        { success: false, error: 'user_message is required and must be a string' },
        { status: 400 }
      );
    }

    // Fetch agent and validate it exists
    const agent = await prisma.agent.findUnique({
      where: { id: agent_id },
    });

    if (!agent) {
      return NextResponse.json({ success: false, error: 'Agent not found' }, { status: 404 });
    }

    // Validate session exists and belongs to the agent
    const session = await prisma.session.findUnique({
      where: { id: session_id },
    });

    if (!session || session.agent_id !== agent_id) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    // STT STUB: user_message is treated as speech-to-text output
    const messageText = user_message.trim();

    // Log user message to InteractionLog
    const userLogEntry = await prisma.interactionLog.create({
      data: {
        session_id,
        role: 'user',
        content: messageText,
        latency_ms: 0, // User message has no latency
      },
    });

    // Track streaming start time for latency calculation
    const streamStartTime = performance.now();
    let firstTokenTime: number | null = null;

    // Create readable stream for SSE response
    const stream = new ReadableStream({
      async start(controller) {
        try {
          let fullResponse = '';
          let chunkCount = 0;

          // Stream response from Groq
          for await (const chunk of streamGroqResponse(agent.system_prompt, messageText)) {
            // Record time to first token
            if (firstTokenTime === null) {
              firstTokenTime = performance.now();
            }

            fullResponse += chunk;
            chunkCount++;

            // Send chunk to client
            const event = JSON.stringify({
              type: 'chunk',
              content: chunk,
              chunkIndex: chunkCount,
            });
            controller.enqueue(`data: ${event}\n\n`);
          }

          // Calculate latency (time to first token)
          const latencyMs = firstTokenTime ? Math.round(firstTokenTime - streamStartTime) : 0;

          // Log AI response to InteractionLog
          await prisma.interactionLog.create({
            data: {
              session_id,
              role: 'agent',
              content: fullResponse,
              latency_ms: latencyMs,
            },
          });

          // TTS STUB: fullResponse would normally be sent to a text-to-speech engine
          // For now, we just signal that streaming is complete

          // Send completion message with metadata
          const doneEvent = JSON.stringify({
            type: 'done',
            latency_ms: latencyMs,
            total_chunks: chunkCount,
            total_tokens: Math.ceil(fullResponse.length / 4), // Rough estimate: ~4 chars per token
            model: GROQ_CONFIG.model,
          });
          controller.enqueue(`data: ${doneEvent}\n\n`);

          controller.close();
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          const errorEvent = JSON.stringify({
            type: 'error',
            error: errorMessage,
          });
          controller.enqueue(`data: ${errorEvent}\n\n`);
          controller.close();
        }
      },
    });

    // Return streaming response
    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Chat API error:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
