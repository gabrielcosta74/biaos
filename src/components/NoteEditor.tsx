import { useState, useEffect } from 'react';
import type { Note } from '../lib/supabase';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, Share, MoreHorizontal } from 'lucide-react';

interface NoteEditorProps {
    note: Note;
    onChange: (updates: Partial<Note>) => void;
    onBack: () => void;
}

export function NoteEditor({ note, onChange, onBack }: NoteEditorProps) {
    const [title, setTitle] = useState(note.title);
    const [content, setContent] = useState(note.content);

    useEffect(() => {
        setTitle(note.title);
        setContent(note.content);
    }, [note.id]);

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setTitle(e.target.value);
        onChange({ title: e.target.value });
    };

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setContent(e.target.value);
        onChange({ content: e.target.value });
    };

    const formattedDate = format(new Date(note.updated_at), "d 'de' MMMM 'às' HH:mm", { locale: ptBR });

    return (
        <div className="editor-view">
            <header className="editor-toolbar ios-glass">
                <button className="btn-back" onClick={onBack}>
                    <ChevronLeft size={24} />
                    <span>Notas</span>
                </button>
                <div style={{ display: 'flex', gap: '15px' }}>
                    <button className="ios-btn-icon"><Share size={20} /></button>
                    <button className="ios-btn-icon"><MoreHorizontal size={20} /></button>
                </div>
            </header>

            <div className="editor-content-area">
                <div style={{ textAlign: 'center', marginBottom: 20, color: 'var(--ios-text-secondary)', fontSize: '0.8rem' }}>
                    {formattedDate}
                </div>
                <input
                    type="text"
                    className="editor-title"
                    value={title}
                    onChange={handleTitleChange}
                    placeholder="Título"
                />
                <textarea
                    className="editor-body"
                    value={content}
                    onChange={handleContentChange}
                    placeholder="Comece a digitar..."
                />
            </div>
        </div>
    );
}
