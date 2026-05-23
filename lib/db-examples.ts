// Example usage of Prisma Client with the generated models
// This file demonstrates how to use the Prisma types in your application

// Note: Use the global prisma instance from lib/db.ts instead of creating new instances
// This file is for reference only - do not use in production

import prisma from '@/lib/db';

// Example: Create an Agent
export async function createAgent(name: string, systemPrompt: string) {
  const agent = await prisma.agent.create({
    data: {
      name,
      system_prompt: systemPrompt,
    },
  });
  return agent;
}

// Example: Create a Session for an Agent
export async function createSession(agentId: string, status: 'active' | 'completed' = 'active') {
  const session = await prisma.session.create({
    data: {
      agent_id: agentId,
      status,
    },
  });
  return session;
}

// Example: Log an interaction
export async function logInteraction(
  sessionId: string,
  role: 'user' | 'agent',
  content: string,
  latencyMs: number
) {
  const log = await prisma.interactionLog.create({
    data: {
      session_id: sessionId,
      role,
      content,
      latency_ms: latencyMs,
    },
  });
  return log;
}

// Example: Get session with all interactions
export async function getSessionWithLogs(sessionId: string) {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      agent: true,
      interaction_logs: {
        orderBy: { created_at: 'asc' },
      },
    },
  });
  return session;
}

// Example: End a session
export async function endSession(sessionId: string) {
  const session = await prisma.session.update({
    where: { id: sessionId },
    data: {
      status: 'completed',
      ended_at: new Date(),
    },
  });
  return session;
}

// Don't forget to disconnect when done
export async function disconnect() {
  await prisma.$disconnect();
}
