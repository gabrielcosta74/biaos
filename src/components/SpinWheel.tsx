import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Trash2 } from 'lucide-react';

interface WheelItem {
    id: string;
    text: string;
    created_by: string;
}

interface SpinWheelProps {
    currentUser: string;
    onCreateDate: (title: string) => void;
}

const COLORS = [
    '#E5A00D', '#34c759', '#FF453A', '#007AFF',
    '#BF5AF2', '#FF9F0A', '#64D2FF', '#FF375F',
    '#30D158', '#5E5CE6', '#AC8E68', '#FF6482',
];

export function SpinWheel({ currentUser, onCreateDate }: SpinWheelProps) {
    const [items, setItems] = useState<WheelItem[]>([]);
    const [newText, setNewText] = useState('');
    const [spinning, setSpinning] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const [rotation, setRotation] = useState(0);
    const [showPopup, setShowPopup] = useState(false);
    const wheelRef = useRef<HTMLDivElement>(null);

    // Fetch items + realtime
    useEffect(() => {
        const fetchItems = () => {
            supabase.from('wheel_items').select('*').order('created_at').then(({ data }) => {
                if (data) setItems(data);
            });
        };
        fetchItems();

        const channel = supabase.channel('wheel-realtime')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'wheel_items' }, () => {
                fetchItems();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    // Optimistic add — update local state immediately, then sync to Supabase
    const addItem = async () => {
        const trimmed = newText.trim();
        if (!trimmed) return;

        const tempId = crypto.randomUUID();
        const optimistic: WheelItem = { id: tempId, text: trimmed, created_by: currentUser };
        setItems(prev => [...prev, optimistic]);
        setNewText('');

        const { data } = await supabase.from('wheel_items').insert({ text: trimmed, created_by: currentUser }).select().single();
        if (data) {
            setItems(prev => prev.map(item => item.id === tempId ? data : item));
        }
    };

    // Optimistic remove
    const removeItem = async (id: string) => {
        setItems(prev => prev.filter(item => item.id !== id));
        await supabase.from('wheel_items').delete().eq('id', id);
    };

    const spin = () => {
        if (items.length < 2 || spinning) return;
        setResult(null);
        setShowPopup(false);
        setSpinning(true);

        const winnerIndex = Math.floor(Math.random() * items.length);
        const segmentAngle = 360 / items.length;
        const extraSpins = (5 + Math.floor(Math.random() * 3)) * 360;
        const targetAngle = extraSpins + (360 - (winnerIndex * segmentAngle + segmentAngle / 2));

        setRotation(prev => prev + targetAngle);

        setTimeout(() => {
            setSpinning(false);
            setResult(items[winnerIndex].text);
            // Small delay before showing popup for dramatic effect
            setTimeout(() => setShowPopup(true), 300);
        }, 4000);
    };

    const segmentAngle = items.length > 0 ? 360 / items.length : 360;

    const gradient = items.length > 0
        ? items.map((_, i) => {
            const color = COLORS[i % COLORS.length];
            const start = (i * segmentAngle).toFixed(2);
            const end = ((i + 1) * segmentAngle).toFixed(2);
            return `${color} ${start}deg ${end}deg`;
        }).join(', ')
        : '#2C2C2E 0deg 360deg';

    return (
        <div className="wheel-view">
            {/* Item List */}
            <div className="wheel-items-section">
                <div className="wheel-input-row">
                    <input
                        type="text"
                        value={newText}
                        onChange={e => setNewText(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addItem()}
                        placeholder="Adicionar idea de date..."
                        className="wheel-input"
                    />
                    <button className="wheel-add-btn" onClick={addItem}>
                        <Plus size={20} />
                    </button>
                </div>

                {items.length === 0 && (
                    <p style={{ color: 'var(--ios-text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '15px 0' }}>
                        Adiciona pelo menos 2 ideias para girar a roda
                    </p>
                )}

                <div className="wheel-items-list">
                    {items.map((item, i) => (
                        <div key={item.id} className="wheel-item-row">
                            <span className="wheel-item-dot" style={{ background: COLORS[i % COLORS.length] }} />
                            <span className="wheel-item-text">{item.text}</span>
                            <button onClick={() => removeItem(item.id)} className="wheel-item-delete">
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Wheel */}
            {items.length >= 2 && (
                <div className="wheel-container">
                    <div className="wheel-pointer">▼</div>
                    <div
                        ref={wheelRef}
                        className="wheel-disc"
                        style={{
                            background: `conic-gradient(${gradient})`,
                            transform: `rotate(${rotation}deg)`,
                            transition: spinning ? 'transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
                        }}
                    >
                        {items.map((item, i) => {
                            const angle = i * segmentAngle + segmentAngle / 2;
                            const truncated = item.text.length > 12 ? item.text.slice(0, 12) + '…' : item.text;
                            return (
                                <div
                                    key={item.id}
                                    className="wheel-label"
                                    style={{
                                        transform: `rotate(${angle}deg) translateY(-75px)`,
                                    }}
                                >
                                    <span style={{ transform: `rotate(${-angle}deg)` }}>{truncated}</span>
                                </div>
                            );
                        })}
                    </div>

                    <button
                        className="wheel-spin-btn"
                        onClick={spin}
                        disabled={spinning || items.length < 2}
                    >
                        {spinning ? '...' : 'Girar'}
                    </button>
                </div>
            )}

            {/* Result Popup Overlay */}
            {showPopup && result && (
                <div className="wheel-popup-overlay" onClick={() => setShowPopup(false)}>
                    <div className="wheel-popup" onClick={e => e.stopPropagation()}>
                        <div className="wheel-popup-emoji">🎲</div>
                        <p className="wheel-popup-label">A sorte escolheu</p>
                        <p className="wheel-popup-result">{result}</p>
                        <button
                            className="ios-btn-tint"
                            style={{ width: '100%', marginTop: 20 }}
                            onClick={() => { onCreateDate(result); setShowPopup(false); setResult(null); }}
                        >
                            Marcar este Date
                        </button>
                        <button
                            style={{ width: '100%', marginTop: 10, padding: 12, color: 'var(--ios-text-secondary)' }}
                            onClick={() => { setShowPopup(false); setResult(null); spin(); }}
                        >
                            Girar outra vez
                        </button>
                        <button
                            style={{ width: '100%', marginTop: 5, padding: 12, color: 'var(--ios-text-secondary)', fontSize: '0.85rem' }}
                            onClick={() => { setShowPopup(false); setResult(null); }}
                        >
                            Fechar
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
