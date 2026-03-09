import type { DateChallenge } from '../lib/supabase';
import { Gamepad2, X } from 'lucide-react';

interface StoryModeProps {
    date: DateChallenge;
    currentUser: string;
    onProceed: () => void;
    onCancel: () => void;
}

export function StoryMode({ date, onProceed, onCancel }: StoryModeProps) {
    return (
        <div className="story-container">
            <div className="story-board ios-glass">
                <button className="close-story" onClick={onCancel}>
                    <X size={24} />
                </button>

                <div className="story-content">
                    <div className="rpg-avatar">🚑</div>
                    <h2 className="fade-in-text">URGÊNCIA HOSPITALAR</h2>
                    <p className="fade-in-text delay-1">
                        O Gabriel deu entrada no hospital com sintomas graves. Tu és a única médica disponível.
                        Se ele não sobreviver... adeus date "{date.title}".
                    </p>

                    <div className="mission-box fade-in-text delay-2">
                        <h3>📜 A Tua Missão</h3>
                        <p>
                            Vais passar por 4 fases de atendimento médico real.
                            Precisas de acertar pelo menos 3 de 4 para salvar o Gabriel e confirmar o date.
                            Boa sorte, doutora.
                        </p>
                    </div>

                    <div className="story-actions fade-in-text delay-3">
                        <button className="btn-arcade-lg" onClick={onProceed}>
                            <Gamepad2 size={24} style={{ marginRight: 10 }} />
                            Começar o Atendimento
                        </button>
                        <button className="btn-secondary" onClick={onCancel}>
                            Desistir (Covarde)
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
