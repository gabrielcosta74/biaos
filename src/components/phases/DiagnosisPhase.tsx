import { useState, useMemo } from 'react';

interface DiagnosisPhaseProps {
    onComplete: (passed: boolean) => void;
}

type Symptom = { id: string; label: string; correctZone: string };
type Zone = { id: string; label: string };
type QuestionSet = { symptoms: Symptom[]; zones: Zone[] };

const QUESTION_SETS: QuestionSet[] = [
    {
        zones: [
            { id: 'eam', label: '🫀 Enfarte (EAM)' },
            { id: 'pneumo', label: '🫁 Pneumotórax' },
            { id: 'drama', label: '🎭 Drama do Gabriel' },
        ],
        symptoms: [
            { id: 's1', label: 'Precordialgia opressiva com irradiação', correctZone: 'eam' },
            { id: 's2', label: 'Supradesnivelamento do segmento ST', correctZone: 'eam' },
            { id: 's3', label: 'Dor pleurítica unilateral súbita', correctZone: 'pneumo' },
            { id: 's4', label: 'Abolição do murmúrio vesicular', correctZone: 'pneumo' },
            { id: 's5', label: '"Acho que vou morrer" (diz isto 3x por dia)', correctZone: 'drama' },
            { id: 's6', label: '"A comida da cantina fez-me mal"', correctZone: 'drama' },
        ],
    },
    {
        zones: [
            { id: 'avc', label: '🧠 AVC' },
            { id: 'enxaqueca', label: '💆 Enxaqueca' },
            { id: 'ressaca', label: '🍺 Ressaca do Gabriel' },
        ],
        symptoms: [
            { id: 's1', label: 'Hemiparesia súbita unilateral', correctZone: 'avc' },
            { id: 's2', label: 'Disartria e desvio da comissura labial', correctZone: 'avc' },
            { id: 's3', label: 'Cefaleia pulsátil com fotofobia', correctZone: 'enxaqueca' },
            { id: 's4', label: 'Aura visual com escotomas', correctZone: 'enxaqueca' },
            { id: 's5', label: '"Bebi só duas imperiais ontem" (mentira)', correctZone: 'ressaca' },
            { id: 's6', label: 'Náuseas matinais com arrependimento', correctZone: 'ressaca' },
        ],
    },
    {
        zones: [
            { id: 'asma', label: '🌬️ Asma' },
            { id: 'ansiedade', label: '😰 Crise de Ansiedade' },
            { id: 'preguica', label: '🛋️ Preguiça Crónica' },
        ],
        symptoms: [
            { id: 's1', label: 'Sibilos expiratórios e dispneia', correctZone: 'asma' },
            { id: 's2', label: 'Pieira noturna com tosse seca', correctZone: 'asma' },
            { id: 's3', label: 'Hiperventilação com alcalose respiratória', correctZone: 'ansiedade' },
            { id: 's4', label: 'Parestesias distais com palpitações', correctZone: 'ansiedade' },
            { id: 's5', label: '"Não consigo respirar" (no sofá a ver Netflix)', correctZone: 'preguica' },
            { id: 's6', label: 'Fadiga extrema após subir 5 degraus', correctZone: 'preguica' },
        ],
    },
];

export function DiagnosisPhase({ onComplete }: DiagnosisPhaseProps) {
    const questionSet = useMemo(() => QUESTION_SETS[Math.floor(Math.random() * QUESTION_SETS.length)], []);
    const [placements, setPlacements] = useState<Record<string, string>>({});
    const [submitted, setSubmitted] = useState(false);
    const [selectedSymptom, setSelectedSymptom] = useState<string | null>(null);

    const { symptoms, zones } = questionSet;
    const availableSymptoms = symptoms.filter(s => !placements[s.id]);

    const handleSymptomTap = (symptomId: string) => {
        if (submitted) return;
        setSelectedSymptom(prev => prev === symptomId ? null : symptomId);
    };

    const handleZoneTap = (zoneId: string) => {
        if (submitted || !selectedSymptom) return;
        setPlacements(prev => ({ ...prev, [selectedSymptom]: zoneId }));
        setSelectedSymptom(null);
    };

    const handleSubmit = () => {
        const correctCount = symptoms.filter(s => placements[s.id] === s.correctZone).length;
        setSubmitted(true);
        setTimeout(() => onComplete(correctCount >= 4), 2000);
    };

    const removeFromZone = (symptomId: string) => {
        if (submitted) return;
        setPlacements(prev => {
            const next = { ...prev };
            delete next[symptomId];
            return next;
        });
        setSelectedSymptom(null);
    };

    const allPlaced = Object.keys(placements).length === symptoms.length;
    const correctCount = symptoms.filter(s => placements[s.id] === s.correctZone).length;

    return (
        <div className="rpg-phase">
            <div className="phase-badge">FASE 2 — DIAGNÓSTICO</div>
            <h2 className="phase-title">Associa os sintomas ao diagnóstico</h2>
            <p className="phase-desc">
                Toca num sintoma, depois toca no diagnóstico correto. Mínimo 4/6 para passar.
            </p>

            {availableSymptoms.length > 0 && (
                <div className="symptom-pool">
                    {availableSymptoms.map(s => (
                        <div
                            key={s.id}
                            className={`symptom-chip ${selectedSymptom === s.id ? 'selected' : ''}`}
                            onClick={() => handleSymptomTap(s.id)}
                        >
                            {s.label}
                        </div>
                    ))}
                </div>
            )}

            {selectedSymptom && (
                <p style={{ color: 'var(--ios-tint)', fontSize: '0.85rem', margin: '10px 0', textAlign: 'center' }}>
                    👆 Agora toca no diagnóstico correto
                </p>
            )}

            {availableSymptoms.length === 0 && !submitted && (
                <p style={{ color: 'var(--ios-text-secondary)', fontSize: '0.85rem', textAlign: 'center', margin: '10px 0' }}>
                    Todos colocados! Verifica e submete.
                </p>
            )}

            <div className="drop-zones">
                {zones.map(zone => {
                    const placed = symptoms.filter(s => placements[s.id] === zone.id);
                    const isTarget = selectedSymptom !== null;
                    return (
                        <div
                            key={zone.id}
                            className={`drop-zone ${isTarget ? 'highlight' : ''}`}
                            onClick={() => handleZoneTap(zone.id)}
                        >
                            <div className="zone-label">{zone.label}</div>
                            <div className="zone-items">
                                {placed.map(s => {
                                    let chipClass = 'symptom-chip placed';
                                    if (submitted) chipClass += s.correctZone === zone.id ? ' correct' : ' wrong';
                                    return (
                                        <div key={s.id} className={chipClass} onClick={(e) => { e.stopPropagation(); removeFromZone(s.id); }}>
                                            {s.label} ✕
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>

            {!submitted && allPlaced && (
                <button className="ios-btn-tint" style={{ marginTop: 20, width: '100%' }} onClick={handleSubmit}>
                    Submeter Diagnóstico
                </button>
            )}

            {submitted && (
                <div className={`phase-feedback ${correctCount >= 4 ? 'ok' : 'fail'}`}>
                    {correctCount >= 4
                        ? `✅ ${correctCount}/6 corretos! O Gabriel não morreu. Desta vez.`
                        : `❌ Só ${correctCount}/6. Se fosses a médica dele, já tinha morrido.`}
                </div>
            )}
        </div>
    );
}
