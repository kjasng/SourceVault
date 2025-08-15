import { NextRequest, NextResponse } from 'next/server';
import { Web3Storage, File as Web3File } from 'web3.storage';
import { PrismaClient } from '@prisma/client';
import { tokenPool } from '@/lib/storage/tokenPool';

const prisma = new PrismaClient();

// Initialize token usage on server start
tokenPool.initializeTokenUsage().catch(console.error);

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    // Get file data from form
    const encryptedFile = formData.get('file') as File;
    const filename = formData.get('filename') as string;
    const originalName = formData.get('originalName') as string;
    const mimeType = formData.get('mimeType') as string;
    const encryptedKey = formData.get('encryptedKey') as string;
    const iv = formData.get('iv') as string;
    const userId = formData.get('userId') as string || 'demo-user-1';
    const fileSize = BigInt(formData.get('fileSize') as string);

    if (!encryptedFile || !filename || !encryptedKey || !iv || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get user and check storage limits
    const user = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        email: `${userId}@sourcevault.app`,
        name: 'Demo User',
      },
    });

    // Check if user has enough storage
    const remainingStorage = user.storageLimit - user.storageUsed;
    if (fileSize > remainingStorage) {
      return NextResponse.json(
        { error: 'Insufficient storage space. Please delete some files.' },
        { status: 400 }
      );
    }

    // Validate file size (max 5GB per file)
    const MAX_FILE_SIZE = 5n * 1024n * 1024n * 1024n; // 5GB
    if (fileSize > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size exceeds 5GB limit' },
        { status: 400 }
      );
    }

    // Get optimal token from pool
    const tokenInfo = await tokenPool.getOptimalToken(fileSize);

    // Create Web3.Storage client with selected token
    const client = new Web3Storage({ token: tokenInfo.token });

    // Prepare file for upload to IPFS
    const fileBuffer = await encryptedFile.arrayBuffer();
    const web3Files = [
      new Web3File([fileBuffer], filename, {
        type: 'application/octet-stream',
      }),
    ];

    // Upload to Web3.Storage
    const cid = await client.put(web3Files, {
      wrapWithDirectory: false,
      onRootCidReady: (localCid: string) => {
        console.log(`Uploading file with CID: ${localCid}`);
      },
    });

    // Save file metadata to database
    const fileRecord = await prisma.file.create({
      data: {
        filename,
        originalName,
        mimeType,
        size: fileSize,
        cid,
        encryptedKey,
        iv,
        tokenIndex: tokenInfo.index,
        userId,
      },
    });

    // Update token usage statistics
    await tokenPool.updateTokenUsage(tokenInfo.index, fileSize);

    // Update user storage usage
    await prisma.user.update({
      where: { id: userId },
      data: {
        storageUsed: {
          increment: fileSize,
        },
      },
    });

    // Get updated storage stats
    const totalUsage = await tokenPool.getTotalUsage();
    const totalCapacity = tokenPool.getTotalCapacity();

    return NextResponse.json({
      success: true,
      file: {
        id: fileRecord.id,
        cid: fileRecord.cid,
        filename: fileRecord.filename,
        size: fileRecord.size.toString(),
        createdAt: fileRecord.createdAt,
      },
      storage: {
        totalUsed: totalUsage.toString(),
        totalCapacity: totalCapacity.toString(),
        percentUsed: Number((Number(totalUsage) * 100) / Number(totalCapacity)),
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}

// Get files for a user
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || 'demo-user-1';

    const files = await prisma.file.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        filename: true,
        originalName: true,
        mimeType: true,
        size: true,
        createdAt: true,
      },
    });

    // Convert BigInt to string for JSON serialization
    const serializedFiles = files.map((file) => ({
      ...file,
      size: file.size.toString(),
    }));

    return NextResponse.json({ files: serializedFiles });
  } catch (error) {
    console.error('Error fetching files:', error);
    return NextResponse.json(
      { error: 'Failed to fetch files' },
      { status: 500 }
    );
  }
}
