"use client";
import { useState, useEffect } from "react";
import { getNotes, addNote, deleteNote } from "./actions";

type Note = {
    id: number;
    title: string;
    content: string;
    createdAt: string;
    updatedAt: string;
};

export default function NotesPage() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");

    async function refreshNotes() {
        const data = await getNotes();
        // Konversi Date ke string agar sesuai tipe Note
        setNotes(data.map((note: Omit<Note, 'createdAt' | 'updatedAt'> & { createdAt: Date; updatedAt: Date }) => ({
            ...note,
            createdAt: note.createdAt.toString(),
            updatedAt: note.updatedAt.toString(),
        })));
    }

    useEffect(() => {
        refreshNotes();
    }, []);

    async function handleAddNote(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        await addNote(title, content);
        setTitle("");
        setContent("");
        refreshNotes();
    }

    async function handleDeleteNote(id: number) {
        await deleteNote(id);
        refreshNotes();
    }

    return (
        <main className="max-w-xl mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Note App</h1>
            <form onSubmit={handleAddNote} className="mb-6">
                <input
                    type="text"
                    placeholder="Title"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    className="border p-2 mr-2"
                    required
                />
                <input
                    type="text"
                    placeholder="Content"
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    className="border p-2 mr-2"
                    required
                />
                <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded">Add</button>
            </form>
            <ul>
                {notes.map(note => (
                    <li key={note.id} className="mb-4 border p-2 rounded">
                        <div className="font-semibold">{note.title}</div>
                        <div>{note.content}</div>
                        <button onClick={() => handleDeleteNote(note.id)} className="text-red-500 mt-2">Delete</button>
                    </li>
                ))}
            </ul>
        </main>
    );
}
