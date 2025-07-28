import { PrismaClient } from '@prisma/client';
import { NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (id) {
        const note = await prisma.note.findUnique({ where: { id: Number(id) } });
        return NextResponse.json(note);
    }
    const notes = await prisma.note.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(notes);
}

export async function PUT(req: Request) {
    const { id, title, content } = await req.json();
    const note = await prisma.note.update({
        where: { id },
        data: { title, content },
    });
    return NextResponse.json(note);
}

export async function DELETE(req: Request) {
    const { id } = await req.json();
    await prisma.note.delete({ where: { id } });
    return NextResponse.json({ success: true });
}
