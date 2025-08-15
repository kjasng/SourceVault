"use client";
import { useState, useEffect } from "react";
import { getNotes, addNote, deleteNote } from "./actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FileUpload from "@/components/FileUploadShadcn";
import FileList from "@/components/FileList";
import { Plus, Trash2, FileIcon, StickyNote } from "lucide-react";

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
    const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null);
    const [fileRefreshTrigger, setFileRefreshTrigger] = useState(0);

    async function refreshNotes() {
        const data = await getNotes();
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
        if (selectedNoteId === id) {
            setSelectedNoteId(null);
        }
        refreshNotes();
    }

    const handleFileUploadComplete = () => {
        setFileRefreshTrigger(prev => prev + 1);
    };

    return (
        <div className="min-h-screen bg-background">
            <div className="max-w-7xl mx-auto p-6">
                <div className="mb-8 text-center">
                    <h1 className="text-4xl font-bold text-primary mb-2">SourceVault</h1>
                    <p className="text-muted-foreground">Secure, encrypted file storage powered by Web3</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Notes Section */}
                    <div className="lg:col-span-2 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <StickyNote className="h-5 w-5" />
                                    Create Note
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleAddNote} className="flex gap-2">
                                    <Input
                                        type="text"
                                        placeholder="Title"
                                        value={title}
                                        onChange={e => setTitle(e.target.value)}
                                        required
                                        className="flex-1"
                                    />
                                    <Input
                                        type="text"
                                        placeholder="Content"
                                        value={content}
                                        onChange={e => setContent(e.target.value)}
                                        required
                                        className="flex-1"
                                    />
                                    <Button type="submit" size="icon">
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Your Notes</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {notes.length === 0 ? (
                                        <div className="text-center py-8 text-muted-foreground">
                                            <StickyNote className="mx-auto h-12 w-12 mb-2" />
                                            <p>No notes yet. Create your first note above!</p>
                                        </div>
                                    ) : (
                                        notes.map(note => (
                                            <div
                                                key={note.id}
                                                className={`p-4 rounded-lg border transition-all cursor-pointer ${
                                                    selectedNoteId === note.id 
                                                        ? 'border-primary bg-primary/5' 
                                                        : 'hover:bg-accent/50'
                                                }`}
                                                onClick={() => setSelectedNoteId(note.id)}
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div className="flex-1">
                                                        <h3 className="font-semibold text-foreground">{note.title}</h3>
                                                        <p className="text-sm text-muted-foreground mt-1">{note.content}</p>
                                                        <p className="text-xs text-muted-foreground mt-2">
                                                            {new Date(note.createdAt).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                    <Button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDeleteNote(note.id);
                                                        }}
                                                        size="icon"
                                                        variant="ghost"
                                                        className="text-destructive hover:text-destructive"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* File Upload Section */}
                    <div className="space-y-6">
                        {selectedNoteId ? (
                            <>
                                <div className="text-sm text-muted-foreground mb-2">
                                    <FileIcon className="inline h-4 w-4 mr-1" />
                                    Uploading files to: <span className="font-medium text-foreground">
                                        {notes.find(n => n.id === selectedNoteId)?.title}
                                    </span>
                                </div>
                                <FileUpload 
                                    noteId={selectedNoteId} 
                                    onUploadComplete={handleFileUploadComplete}
                                />
                                <FileList 
                                    noteId={selectedNoteId} 
                                    refreshTrigger={fileRefreshTrigger}
                                />
                            </>
                        ) : (
                            <Card>
                                <CardContent className="p-6">
                                    <div className="text-center text-muted-foreground">
                                        <FileIcon className="mx-auto h-12 w-12 mb-2" />
                                        <p>Select a note to upload files</p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}