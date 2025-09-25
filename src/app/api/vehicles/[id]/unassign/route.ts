import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const { id } = params;
  try {
    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: { assignedDriverId: null, status: 'available' },
    });
    await prisma.activityLog.create({
      data: {
        userId: null, // Fill with actor id if available
        action: 'UNASSIGN_VEHICLE',
        entityType: 'vehicle',
        entityId: id,
        metadata: {},
      },
    });
    return NextResponse.json({ data: vehicle });
  } catch {
    return NextResponse.json({ error: { code: 500, message: 'Unassign failed' } }, { status: 500 });
  }
}
