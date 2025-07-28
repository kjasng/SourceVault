import { PrismaClient } from '@prisma/client';
import { NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function GET() {
    const notes = await prisma.note.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(notes);
}

export async function POST(req: Request) {
    const { title, content } = await req.json();
    const note = await prisma.note.create({
        data: { title, content },
    });
    return NextResponse.json(note);
}
