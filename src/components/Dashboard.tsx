import { useState } from 'react';
import type { DateChallenge } from '../lib/supabase';
import { format } from 'date-fns';
import { Trash2, CheckCircle2, Plus } from 'lucide-react';
import { MiniCalendar } from './MiniCalendar';
import { WeatherWidget } from './WeatherWidget';

interface DashboardProps {
    dates: DateChallenge[];
    currentUser: string;
    onLogout: () => void;
    isLoading: boolean;
    onCreateDate: (title: string, date_time: string) => Promise<void>;
    onDeleteDate: (id: string) => Promise<void>;
    onStartChallenge: (id: string) => void;
}

export function Dashboard({
    dates,
    onCreateDate,
    onDeleteDate,
    onStartChallenge
}: DashboardProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newDateTime, setNewDateTime] = useState('');

    const pendingDates = dates.filter(d => d.status === 'pending');
    const confirmedDates = dates.filter(d => d.status === 'confirmed');

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle || !newDateTime) return;
        await onCreateDate(newTitle, newDateTime);
        setIsModalOpen(false);
        setNewTitle('');
        setNewDateTime('');
    };

    return (
        <div className="dates-view">
            {/* Calendar & Weather */}
            <MiniCalendar
                allDates={dates}
            />
            <WeatherWidget />

            {/* Pending Section */}
            <section>
                <h2 className="section-header">Pendentes</h2>
                {pendingDates.length === 0 && (
                    <div style={{ color: 'var(--ios-text-secondary)', fontSize: '0.95rem', padding: '10px 0' }}>
                        Nenhum date pendente.
                    </div>
                )}
                {pendingDates.map(date => (
                    <div key={date.id} className="ios-card">
                        <div className="ios-card-header">
                            <span className="ios-card-title">{date.title}</span>
                            <button onClick={() => onDeleteDate(date.id)} style={{ color: 'var(--ios-red)', background: 'none', border: 'none', padding: 4 }}>
                                <Trash2 size={16} />
                            </button>
                        </div>
                        <div className="ios-card-body">
                            <p>{format(new Date(date.date_time), "dd/MM/yyyy 'às' HH:mm")}</p>
                        </div>
                        <button className="ios-btn-tint" onClick={() => onStartChallenge(date.id)}>
                            Salvar o Gabriel
                        </button>
                    </div>
                ))}
            </section>

            {/* Confirmed Section */}
            <section>
                <h2 className="section-header">Confirmados</h2>
                {confirmedDates.length === 0 && (
                    <div style={{ color: 'var(--ios-text-secondary)', fontSize: '0.95rem', padding: '10px 0' }}>
                        Nenhum date confirmado ainda.
                    </div>
                )}
                {confirmedDates.map(date => (
                    <div key={date.id} className="ios-card">
                        <div className="ios-card-header">
                            <span className="ios-card-title">{date.title}</span>
                            <CheckCircle2 size={18} color="#34c759" />
                        </div>
                        <div className="ios-card-body">
                            <p>{format(new Date(date.date_time), "dd/MM/yyyy 'às' HH:mm")}</p>
                        </div>
                    </div>
                ))}
            </section>

            {/* FAB for new date */}
            <button className="fab-button" onClick={() => setIsModalOpen(true)}>
                <Plus size={24} />
            </button>

            {/* iOS Action Sheet Modal */}
            {isModalOpen && (
                <div className="ios-modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="ios-action-sheet" onClick={e => e.stopPropagation()}>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 600, marginBottom: 20 }}>Novo Date</h2>
                        <form onSubmit={handleCreate}>
                            <div style={{ marginBottom: 15 }}>
                                <label style={{ display: 'block', color: 'var(--ios-text-secondary)', marginBottom: 6, fontSize: '0.9rem' }}>O que?</label>
                                <input
                                    type="text"
                                    value={newTitle}
                                    onChange={e => setNewTitle(e.target.value)}
                                    placeholder="Ex: Sushi no japonês"
                                    required
                                    autoFocus
                                    style={{ width: '100%', padding: 12, background: 'var(--ios-bg)', borderRadius: 8, border: '0.5px solid var(--ios-separator)', color: 'white', fontSize: '1rem' }}
                                />
                            </div>
                            <div style={{ marginBottom: 20 }}>
                                <label style={{ display: 'block', color: 'var(--ios-text-secondary)', marginBottom: 6, fontSize: '0.9rem' }}>Quando?</label>
                                <input
                                    type="datetime-local"
                                    value={newDateTime}
                                    onChange={e => setNewDateTime(e.target.value)}
                                    required
                                    style={{ width: '100%', padding: 12, background: 'var(--ios-bg)', borderRadius: 8, border: '0.5px solid var(--ios-separator)', color: 'white', fontSize: '1rem' }}
                                />
                            </div>
                            <button type="submit" className="ios-btn-tint" style={{ width: '100%' }}>Criar Desafio</button>
                            <button type="button" onClick={() => setIsModalOpen(false)} style={{ width: '100%', marginTop: 10, padding: 12, color: 'var(--ios-red)', fontWeight: 600, fontSize: '1rem' }}>
                                Cancelar
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
