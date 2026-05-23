import { PrismaClient } from '@/app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

/**
 * Global Prisma Client instance
 * Using a singleton pattern to avoid creating multiple instances
 */
let prisma: any;

declare global {
  var prismaGlobal: any;
}

if (process.env.NODE_ENV === 'production') {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);

  prisma = new PrismaClient({ adapter });
} else {
  if (!global.prismaGlobal) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not set');
    }

    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool);

    global.prismaGlobal = new PrismaClient({ adapter });
  }
  prisma = global.prismaGlobal;
}

export default prisma;

/**
 * Type-safe response wrapper for API endpoints
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp?: string;
}

/**
 * Wrapper for successful API responses
 */
export function successResponse<T>(data: T, statusCode = 200): [ApiResponse<T>, number] {
  return [
    {
      success: true,
      data,
      timestamp: new Date().toISOString(),
    },
    statusCode,
  ];
}

/**
 * Wrapper for error API responses
 */
export function errorResponse(error: string, statusCode = 500): [ApiResponse<null>, number] {
  return [
    {
      success: false,
      error,
      timestamp: new Date().toISOString(),
    },
    statusCode,
  ];
}

/**
 * Database query functions
 */

export async function getAllAgents() {
  return prisma.agent.findMany({
    orderBy: { created_at: 'desc' },
  });
}

export async function createAgent(name: string, systemPrompt: string) {
  return prisma.agent.create({
    data: {
      name,
      system_prompt: systemPrompt,
    },
  });
}

export async function getAgentById(id: string) {
  return prisma.agent.findUnique({
    where: { id },
  });
}

export async function getSessionsByAgentId(agentId: string) {
  return prisma.session.findMany({
    where: { agent_id: agentId },
    include: {
      agent: true,
    },
    orderBy: { created_at: 'desc' },
  });
}

export async function getInteractionLogsBySessionId(sessionId: string) {
  return prisma.interactionLog.findMany({
    where: { session_id: sessionId },
    orderBy: { created_at: 'asc' },
  });
}

export async function getSessionById(id: string) {
  return prisma.session.findUnique({
    where: { id },
    include: {
      agent: true,
      interaction_logs: {
        orderBy: { created_at: 'asc' },
      },
    },
  });
}

export async function getMetrics() {
  const [totalSessions, completedSessions, logs] = await Promise.all([
    prisma.session.count(),
    prisma.session.count({
      where: { status: 'completed' },
    }),
    prisma.interactionLog.findMany({
      select: { latency_ms: true },
    }),
  ]);

  const latencies = logs.map((log: any) => log.latency_ms);
  const averageLatency =
    latencies.length > 0 ? Math.round(latencies.reduce((a: number, b: number) => a + b, 0) / latencies.length) : 0;
  const maxLatency = latencies.length > 0 ? Math.max(...latencies) : 0;
  const minLatency = latencies.length > 0 ? Math.min(...latencies) : 0;

  return {
    totalSessions,
    completedSessions,
    activeSessions: totalSessions - completedSessions,
    averageLatencyMs: averageLatency,
    maxLatencyMs: maxLatency,
    minLatencyMs: minLatency,
    totalInteractions: logs.length,
  };
}

export async function updateAgent(id: string, name: string, systemPrompt: string) {
  return prisma.agent.update({
    where: { id },
    data: {
      name,
      system_prompt: systemPrompt,
    },
  });
}

export async function deleteAgent(id: string) {
  return prisma.agent.delete({
    where: { id },
  });
}

export async function createSession(agentId: string) {
  return prisma.session.create({
    data: {
      agent_id: agentId,
      status: 'active',
    }
  });
}

