import type { Note } from '../lib/supabase';
import { format } from 'date-fns';
import { Trash2 } from 'lucide-react';

interface NotesListProps {
    notes: Note[];
    onSelect: (id: string) => void;
    onDelete: (id: string) => void;
}

export function NotesList({ notes, onSelect, onDelete }: NotesListProps) {

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const today = new Date();

        if (date.toDateString() === today.toDateString()) {
            return format(date, "HH:mm");
        }
        return format(date, "dd/MM/yy");
    };

    const handleDelete = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        onDelete(id);
    };

    return (
        <div className="notes-list">
            {notes.length === 0 && (
                <div style={{ textAlign: 'center', marginTop: 50, color: 'var(--ios-text-secondary)' }}>
                    Nenhuma Nota
                </div>
            )}

            {notes.map(note => (
                <div key={note.id} className="note-item-row" onClick={() => onSelect(note.id)}>
                    <div className="note-row-top">
                        <span className="note-title">{note.title || 'Nova Nota'}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span className="note-date">{formatDate(note.updated_at)}</span>
                            <button onClick={(e) => handleDelete(e, note.id)} style={{ color: 'var(--ios-red)', padding: 4, display: 'flex' }}>
                                <Trash2 size={14} />
                            </button>
                        </div>
                    </div>
                    <div className="note-preview">
                        {note.content ? note.content.substring(0, 50) + (note.content.length > 50 ? '...' : '') : 'Texto adicional não preenchido'}
                    </div>
                </div>
            ))}
        </div>
    );
}
