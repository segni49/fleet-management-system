import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';


const AssignSchema = z.object({ driverId: z.string().uuid() });

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const { id: vehicleId } = params;
  const body = await req.json();
  const parsed = AssignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 400, message: 'Validation failed', details: parsed.error.issues } }, { status: 400 });
  }
  const { driverId } = parsed.data;
  // Transactional guard: prevent assigning if driver or vehicle has in_progress trip
  const activeTrip = await prisma.trip.findFirst({
    where: {
      OR: [
        { driverId, status: 'in_progress' },
        { vehicleId, status: 'in_progress' },
      ],
    },
  });
  if (activeTrip) {
    return NextResponse.json({ error: { code: 409, message: 'Driver or vehicle has an in-progress trip.' } }, { status: 409 });
  }
  try {
    const vehicle = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { assignedDriverId: driverId, status: 'assigned' },
    });
    await prisma.activityLog.create({
      data: {
        userId: null, // Fill with actor id if available
        action: 'ASSIGN_VEHICLE',
        entityType: 'vehicle',
        entityId: vehicleId,
        metadata: { driverId },
      },
    });
    return NextResponse.json({ data: vehicle });
  } catch {
    return NextResponse.json({ error: { code: 500, message: 'Assignment failed' } }, { status: 500 });
  }
}
