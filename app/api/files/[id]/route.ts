import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { tokenPool } from '@/lib/storage/tokenPool';

const prisma = new PrismaClient();

// Download file
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const fileId = params.id;

    // Get file metadata from database
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      select: {
        id: true,
        filename: true,
        originalName: true,
        mimeType: true,
        size: true,
        cid: true,
        encryptedKey: true,
        iv: true,
        tokenIndex: true,
      },
    });

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    // Construct IPFS gateway URL
    // Using public gateways as fallback options
    const gateways = [
      `https://${file.cid}.ipfs.w3s.link`,
      `https://ipfs.io/ipfs/${file.cid}`,
      `https://gateway.pinata.cloud/ipfs/${file.cid}`,
      `https://cloudflare-ipfs.com/ipfs/${file.cid}`,
    ];

    // Try to fetch from IPFS gateways
    let fileData: ArrayBuffer | null = null;
    let lastError: Error | null = null;

    for (const gateway of gateways) {
      try {
        const response = await fetch(gateway, {
          signal: AbortSignal.timeout(30000), // 30 second timeout
        });

        if (response.ok) {
          fileData = await response.arrayBuffer();
          break;
        }
      } catch (error) {
        lastError = error as Error;
        console.warn(`Failed to fetch from ${gateway}:`, error);
      }
    }

    if (!fileData) {
      console.error('Failed to fetch from all gateways:', lastError);
      return NextResponse.json(
        { error: 'Failed to retrieve file from IPFS' },
        { status: 500 }
      );
    }

    // Return encrypted file data along with decryption info
    return NextResponse.json({
      success: true,
      file: {
        id: file.id,
        filename: file.filename,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: file.size.toString(),
        encryptedKey: file.encryptedKey,
        iv: file.iv,
        data: Buffer.from(fileData).toString('base64'),
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: 'Failed to download file' },
      { status: 500 }
    );
  }
}

// Delete file
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const fileId = params.id;

    // Get file metadata
    const file = await prisma.file.findUnique({
      where: { id: fileId },
    });

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    // Delete file record from database
    await prisma.file.delete({
      where: { id: fileId },
    });

    // Update token usage statistics
    await tokenPool.decrementTokenUsage(file.tokenIndex, file.size);

    // Update user storage usage
    await prisma.user.update({
      where: { id: file.userId },
      data: {
        storageUsed: {
          decrement: file.size,
        },
      },
    });

    // Note: Files on IPFS are immutable and can't be deleted
    // They will be garbage collected if not pinned elsewhere

    return NextResponse.json({
      success: true,
      message: 'File record deleted successfully',
    });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    );
  }
}