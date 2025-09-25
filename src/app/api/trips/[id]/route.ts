import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const idSchema = z.object({ id: z.string().uuid() });

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const parsed = idSchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 400, message: 'Invalid trip id' } }, { status: 400 });
  }
  const trip = await prisma.trip.findUnique({
    where: { id: params.id },
    include: { driver: { select: { id: true, name: true } }, vehicle: { select: { id: true, plateNumber: true } } },
  });
  if (!trip) {
    return NextResponse.json({ error: { code: 404, message: 'Trip not found' } }, { status: 404 });
  }
  return NextResponse.json({ data: trip });
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const parsed = idSchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 400, message: 'Invalid trip id' } }, { status: 400 });
  }
  const body = await req.json();
  // TODO: Add validation for update fields
  try {
    const updated = await prisma.trip.update({
      where: { id: params.id },
      data: body,
    });
    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: { code: 500, message: 'Update failed' } }, { status: 500 });
  }
}
