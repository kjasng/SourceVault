"use server";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export async function getNotes() {
    return await prisma.note.findMany({ orderBy: { createdAt: "desc" } });
}

export async function addNote(title: string, content: string) {
    await prisma.note.create({ data: { title, content } });
}

export async function deleteNote(id: number) {
    await prisma.note.delete({ where: { id } });
}
