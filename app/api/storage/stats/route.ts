import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || 'demo-user-1';

    // Get or create user
    const user = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        email: `${userId}@sourcevault.app`,
        name: 'Demo User',
      },
    });

    // Get file count for user
    const fileCount = await prisma.file.count({
      where: { userId },
    });

    // Get file type distribution
    const files = await prisma.file.findMany({
      where: { userId },
      select: {
        mimeType: true,
        size: true,
      },
    });

    const typeDistribution = files.reduce((acc, file) => {
      const type = file.mimeType.split('/')[0] || 'other';
      if (!acc[type]) {
        acc[type] = {
          count: 0,
          size: 0n,
        };
      }
      acc[type].count++;
      acc[type].size += file.size;
      return acc;
    }, {} as Record<string, { count: number; size: bigint }>);

    // Serialize BigInt values
    const serializedDistribution = Object.entries(typeDistribution).reduce((acc, [key, value]) => {
      acc[key] = {
        count: value.count,
        size: value.size.toString(),
      };
      return acc;
    }, {} as Record<string, { count: number; size: string }>);

    return NextResponse.json({
      userId: user.id,
      storageUsed: Number(user.storageUsed),
      storageLimit: Number(user.storageLimit),
      remainingStorage: Number(user.storageLimit - user.storageUsed),
      percentageUsed: Number((user.storageUsed * 100n) / user.storageLimit),
      fileCount,
      typeDistribution: serializedDistribution,
    });
  } catch (error) {
    console.error('Error fetching storage stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch storage statistics' },
      { status: 500 }
    );
  }
}