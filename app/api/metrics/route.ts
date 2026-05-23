import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET() {
  try {
    // 1. totalCalls
    const totalCalls = await prisma.session.count();

    // 2. avgLatency
    const agentLogs = await prisma.interactionLog.findMany({
      where: { role: 'agent' },
      select: { latency_ms: true }
    });
    const avgLatency = agentLogs.length > 0
      ? Math.round(agentLogs.reduce((acc: number, log: any) => acc + log.latency_ms, 0) / agentLogs.length)
      : 0;

    // 3. activeAgents
    const agentsWithSessions = await prisma.agent.findMany({
      include: {
        _count: {
          select: { sessions: true }
        }
      }
    });
    
    const activeAgents = agentsWithSessions
      .map((agent: any) => ({
        id: agent.id,
        name: agent.name,
        calls: agent._count.sessions,
        status: agent._count.sessions > 0 ? 'online' : 'offline'
      }))
      .sort((a: any, b: any) => b.calls - a.calls);

    // 4. chartData
    const recentLogs = await prisma.interactionLog.findMany({
      where: { role: 'agent' },
      orderBy: { created_at: 'desc' },
      take: 20,
      select: { created_at: true, latency_ms: true }
    });

    const chartData = recentLogs.reverse().map((log: any) => {
      const date = new Date(log.created_at);
      return {
        time: `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`,
        latency: log.latency_ms
      };
    });

    const finalChartData = chartData.length > 0 ? chartData : [
      { time: '00:00', latency: 0 },
      { time: '04:00', latency: 0 },
      { time: '08:00', latency: 0 }
    ];

    return NextResponse.json({
      success: true,
      data: {
        totalCalls,
        avgLatency,
        activeAgents,
        chartData: finalChartData
      }
    });

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to calculate metrics';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
