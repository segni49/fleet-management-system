import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const statusSchema = z.object({ nextStatus: z.enum(['in_progress', 'completed', 'cancelled']) });

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const parsed = z.object({ id: z.string().uuid() }).safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 400, message: 'Invalid trip id' } }, { status: 400 });
  }
  const body = await req.json();
  const statusParsed = statusSchema.safeParse(body);
  if (!statusParsed.success) {
    return NextResponse.json({ error: { code: 400, message: 'Invalid status' } }, { status: 400 });
  }
  const { nextStatus } = statusParsed.data;
  // Validate allowed transitions
  const trip = await prisma.trip.findUnique({ where: { id: params.id } });
  if (!trip) {
    return NextResponse.json({ error: { code: 404, message: 'Trip not found' } }, { status: 404 });
  }
  const allowed =
    (trip.status === 'scheduled' && nextStatus === 'in_progress') ||
    (trip.status === 'in_progress' && (nextStatus === 'completed' || nextStatus === 'cancelled'));
  if (!allowed) {
    return NextResponse.json({ error: { code: 400, message: 'Invalid status transition' } }, { status: 400 });
  }
  const update: Record<string, unknown> = { status: nextStatus };
  if (nextStatus === 'in_progress') update.startedAt = new Date();
  if (nextStatus === 'completed' || nextStatus === 'cancelled') update.completedAt = new Date();
  try {
    const updated = await prisma.trip.update({ where: { id: params.id }, data: update });
    await prisma.activityLog.create({
      data: {
        userId: null, // Fill with actor id if available
        action: 'UPDATE_TRIP_STATUS',
        entityType: 'trip',
        entityId: params.id,
        metadata: { from: trip.status, to: nextStatus },
      },
    });
    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: { code: 500, message: 'Status update failed' } }, { status: 500 });
  }
}
