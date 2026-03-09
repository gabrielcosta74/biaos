import { useState } from 'react';
import { TriagePhase } from './phases/TriagePhase';
import { DiagnosisPhase } from './phases/DiagnosisPhase';
import { DefibrillatorPhase } from './phases/DefibrillatorPhase';
import { RecoveryPhase } from './phases/RecoveryPhase';

interface MedicalRPGProps {
    onWin: () => void;
    onLose: () => void;
}

const TOTAL_PHASES = 4;
const MIN_TO_WIN = 3;

export function MedicalRPG({ onWin, onLose }: MedicalRPGProps) {
    const [currentPhase, setCurrentPhase] = useState(0);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);

    const handlePhaseComplete = (passed: boolean) => {
        const newScore = passed ? score + 1 : score;
        setScore(newScore);

        if (currentPhase + 1 >= TOTAL_PHASES) {
            // All phases done
            setFinished(true);
            const won = newScore >= MIN_TO_WIN;
            setTimeout(() => {
                if (won) onWin();
                else onLose();
            }, 4000);
        } else {
            setTimeout(() => setCurrentPhase(prev => prev + 1), 2500);
        }
    };

    if (finished) {
        const won = score >= MIN_TO_WIN;
        return (
            <div className="rpg-container">
                <div className="rpg-result">
                    <div className="result-icon">{won ? '🎉' : '💀'}</div>
                    <h2>{won ? 'O Gabriel Sobreviveu!' : 'O Gabriel Morreu.'}</h2>
                    <p className="result-score">{score}/{TOTAL_PHASES} fases corretas</p>
                    <p className="result-msg">
                        {won
                            ? 'Talvez a faculdade de medicina sirva para alguma coisa. Date confirmado!'
                            : 'Sem date. Volta a estudar, doutora.'}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="rpg-container">
            {/* Progress bar */}
            <div className="rpg-progress">
                <div className="rpg-progress-bar" style={{ width: `${((currentPhase) / TOTAL_PHASES) * 100}%` }} />
            </div>
            <div className="rpg-score-bar">
                <span>Fase {currentPhase + 1} de {TOTAL_PHASES}</span>
                <span>Acertos: {score}</span>
            </div>

            {/* Render current phase */}
            {currentPhase === 0 && <TriagePhase onComplete={handlePhaseComplete} />}
            {currentPhase === 1 && <DiagnosisPhase onComplete={handlePhaseComplete} />}
            {currentPhase === 2 && <DefibrillatorPhase onComplete={handlePhaseComplete} />}
            {currentPhase === 3 && <RecoveryPhase onComplete={handlePhaseComplete} />}
        </div>
    );
}
