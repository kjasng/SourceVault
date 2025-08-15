import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface TokenInfo {
  index: number;
  token: string;
  bytesUsed: bigint;
  filesCount: number;
}

class TokenPoolManager {
  private tokens: string[] = [];
  private currentIndex: number = 0;
  private readonly MAX_TOKEN_SIZE = 1024n * 1024n * 1024n * 1024n; // 1TB per token

  constructor() {
    this.loadTokens();
  }

  private loadTokens() {
    const tokensEnv = process.env.WEB3_STORAGE_TOKENS;
    if (!tokensEnv) {
      throw new Error('WEB3_STORAGE_TOKENS environment variable is not set');
    }

    try {
      this.tokens = JSON.parse(tokensEnv);
      if (!Array.isArray(this.tokens) || this.tokens.length === 0) {
        throw new Error('WEB3_STORAGE_TOKENS must be a non-empty array');
      }
    } catch (error) {
      console.error('Failed to parse WEB3_STORAGE_TOKENS:', error);
      throw new Error('Invalid WEB3_STORAGE_TOKENS format. Must be a JSON array of strings');
    }
  }

  async initializeTokenUsage() {
    // Initialize token usage records for all tokens
    for (let i = 0; i < this.tokens.length; i++) {
      await prisma.tokenUsage.upsert({
        where: { tokenIndex: i },
        update: {},
        create: {
          tokenIndex: i,
          bytesUsed: 0n,
          filesCount: 0,
        },
      });
    }
  }

  async getOptimalToken(fileSize: bigint): Promise<TokenInfo> {
    // Get all token usage stats
    const usageStats = await prisma.tokenUsage.findMany({
      orderBy: { bytesUsed: 'asc' },
    });

    // Find token with enough space
    for (const stats of usageStats) {
      const remainingSpace = this.MAX_TOKEN_SIZE - stats.bytesUsed;
      if (remainingSpace >= fileSize && stats.tokenIndex < this.tokens.length) {
        return {
          index: stats.tokenIndex,
          token: this.tokens[stats.tokenIndex],
          bytesUsed: stats.bytesUsed,
          filesCount: stats.filesCount,
        };
      }
    }

    // If no token has space, try round-robin (for emergency)
    const index = this.currentIndex;
    this.currentIndex = (this.currentIndex + 1) % this.tokens.length;
    
    const usage = await prisma.tokenUsage.findUnique({
      where: { tokenIndex: index },
    });

    return {
      index,
      token: this.tokens[index],
      bytesUsed: usage?.bytesUsed || 0n,
      filesCount: usage?.filesCount || 0,
    };
  }

  async updateTokenUsage(tokenIndex: number, fileSize: bigint) {
    await prisma.tokenUsage.update({
      where: { tokenIndex },
      data: {
        bytesUsed: { increment: fileSize },
        filesCount: { increment: 1 },
      },
    });
  }

  async decrementTokenUsage(tokenIndex: number, fileSize: bigint) {
    await prisma.tokenUsage.update({
      where: { tokenIndex },
      data: {
        bytesUsed: { decrement: fileSize },
        filesCount: { decrement: 1 },
      },
    });
  }

  async getTokenStats() {
    const stats = await prisma.tokenUsage.findMany({
      orderBy: { tokenIndex: 'asc' },
    });

    return stats.map(stat => ({
      tokenIndex: stat.tokenIndex,
      bytesUsed: stat.bytesUsed,
      filesCount: stat.filesCount,
      percentUsed: Number((stat.bytesUsed * 100n) / this.MAX_TOKEN_SIZE),
      remainingBytes: this.MAX_TOKEN_SIZE - stat.bytesUsed,
    }));
  }

  getTotalCapacity(): bigint {
    return BigInt(this.tokens.length) * this.MAX_TOKEN_SIZE;
  }

  async getTotalUsage(): Promise<bigint> {
    const stats = await prisma.tokenUsage.aggregate({
      _sum: { bytesUsed: true },
    });
    return stats._sum.bytesUsed || 0n;
  }
}

// Export singleton instance
export const tokenPool = new TokenPoolManager();

// Helper function to format bytes
export function formatBytes(bytes: bigint): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = Number(bytes);
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }

  return `${value.toFixed(2)} ${units[unitIndex]}`;
}