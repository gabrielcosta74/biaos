import { useState, useMemo, useRef } from 'react';

interface RecoveryPhaseProps {
    onComplete: (passed: boolean) => void;
}

type Step = { id: string; label: string; correctIndex: number };
type StepSet = { title: string; desc: string; steps: Step[] };

const STEP_SETS: StepSet[] = [
    {
        title: 'Estabilizar o Gabriel pós-crise',
        desc: 'O Gabriel sobreviveu (por pouco). Agora tens de organizar os procedimentos de estabilização. Ordena corretamente!',
        steps: [
            { id: 'a', label: 'Avaliar o estado de consciência (AVDN)', correctIndex: 0 },
            { id: 'b', label: 'Assegurar via aérea permeável', correctIndex: 1 },
            { id: 'c', label: 'Monitorizar sinais vitais (FC, TA, SpO2)', correctIndex: 2 },
            { id: 'd', label: 'Administrar terapêutica prescrita', correctIndex: 3 },
            { id: 'e', label: 'Registar tudo no processo clínico', correctIndex: 4 },
        ],
    },
    {
        title: 'Alta hospitalar do Gabriel',
        desc: 'Milagrosamente, o Gabriel vai ter alta. Mas tens de organizar o processo. Ordena os passos!',
        steps: [
            { id: 'a', label: 'Confirmar que os sinais vitais estão estáveis', correctIndex: 0 },
            { id: 'b', label: 'Rever a medicação para domicílio', correctIndex: 1 },
            { id: 'c', label: 'Explicar os sinais de alarme ao paciente', correctIndex: 2 },
            { id: 'd', label: 'Agendar consulta de follow-up', correctIndex: 3 },
            { id: 'e', label: 'Assinar a nota de alta', correctIndex: 4 },
        ],
    },
    {
        title: 'Reanimação do Gabriel',
        desc: 'O Gabriel parou. Tens de fazer a abordagem ABCDE. Qual é a ordem correta?',
        steps: [
            { id: 'a', label: 'A — Abrir a via aérea', correctIndex: 0 },
            { id: 'b', label: 'B — Verificar a ventilação', correctIndex: 1 },
            { id: 'c', label: 'C — Avaliar a circulação', correctIndex: 2 },
            { id: 'd', label: 'D — Avaliar disfunção neurológica', correctIndex: 3 },
            { id: 'e', label: 'E — Exposição e exame completo', correctIndex: 4 },
        ],
    },
];

function shuffle<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

export function RecoveryPhase({ onComplete }: RecoveryPhaseProps) {
    const stepSet = useMemo(() => STEP_SETS[Math.floor(Math.random() * STEP_SETS.length)], []);
    const [order, setOrder] = useState<Step[]>(() => shuffle(stepSet.steps));
    const [submitted, setSubmitted] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const dragIndexRef = useRef<number | null>(null);

    const handleDragStart = (index: number) => { dragIndexRef.current = index; };
    const handleDrop = (targetIndex: number) => {
        if (dragIndexRef.current === null) return;
        const newOrder = [...order];
        const [moved] = newOrder.splice(dragIndexRef.current, 1);
        newOrder.splice(targetIndex, 0, moved);
        setOrder(newOrder);
        dragIndexRef.current = null;
    };

    const handleTap = (index: number) => {
        if (submitted) return;
        if (selectedIndex === null) {
            setSelectedIndex(index);
        } else {
            const newOrder = [...order];
            [newOrder[selectedIndex], newOrder[index]] = [newOrder[index], newOrder[selectedIndex]];
            setOrder(newOrder);
            setSelectedIndex(null);
        }
    };

    const handleSubmit = () => {
        const correctCount = order.filter((step, i) => step.correctIndex === i).length;
        setSubmitted(true);
        setTimeout(() => onComplete(correctCount >= 4), 2000);
    };

    const correctCount = order.filter((step, i) => step.correctIndex === i).length;

    return (
        <div className="rpg-phase">
            <div className="phase-badge">FASE 4 — PÓS-OPERATÓRIO</div>
            <h2 className="phase-title">{stepSet.title}</h2>
            <p className="phase-desc">{stepSet.desc}</p>

            <div className="reorder-list">
                {order.map((step, i) => {
                    let className = 'reorder-item';
                    if (selectedIndex === i) className += ' selected';
                    if (submitted) className += step.correctIndex === i ? ' correct' : ' wrong';

                    return (
                        <div
                            key={step.id}
                            className={className}
                            draggable={!submitted}
                            onDragStart={() => handleDragStart(i)}
                            onDragOver={e => e.preventDefault()}
                            onDrop={() => handleDrop(i)}
                            onClick={() => handleTap(i)}
                        >
                            <span className="reorder-num">{i + 1}</span>
                            {step.label}
                        </div>
                    );
                })}
            </div>

            {!submitted && (
                <button className="ios-btn-tint" style={{ marginTop: 20, width: '100%' }} onClick={handleSubmit}>
                    Confirmar Ordem
                </button>
            )}

            {submitted && (
                <div className={`phase-feedback ${correctCount >= 4 ? 'ok' : 'fail'}`}>
                    {correctCount >= 4
                        ? `✅ ${correctCount}/5 na ordem certa! O Gabriel agradece a tua organização.`
                        : `❌ Só ${correctCount}/5 corretos. Se isto fosse a sério, o Gabriel estava mal.`}
                </div>
            )}
        </div>
    );
}
