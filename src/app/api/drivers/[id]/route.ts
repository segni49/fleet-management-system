import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const idSchema = z.object({ id: z.string().uuid() });

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const parsed = idSchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 400, message: 'Invalid driver id' } }, { status: 400 });
  }
  const driver = await prisma.driverProfile.findUnique({
    where: { id: params.id },
    include: { user: { select: { id: true, name: true, email: true, role: true } } },
  });
  if (!driver) {
    return NextResponse.json({ error: { code: 404, message: 'Driver not found' } }, { status: 404 });
  }
  return NextResponse.json({ data: driver });
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const parsed = idSchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 400, message: 'Invalid driver id' } }, { status: 400 });
  }
  const body = await req.json();
  // TODO: Add validation for update fields
  try {
    const updated = await prisma.driverProfile.update({
      where: { id: params.id },
      data: body,
    });
    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: { code: 500, message: 'Update failed' } }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const parsed = idSchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 400, message: 'Invalid driver id' } }, { status: 400 });
  }
  // TODO: Add transactional guard to block delete if active trip exists
  try {
    await prisma.driverProfile.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: { code: 500, message: 'Delete failed' } }, { status: 500 });
  }
}
