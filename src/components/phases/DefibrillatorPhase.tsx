import { useState, useEffect, useRef, useMemo } from 'react';

interface DefibrillatorPhaseProps {
    onComplete: (passed: boolean) => void;
}

export function DefibrillatorPhase({ onComplete }: DefibrillatorPhaseProps) {
    const [state, setState] = useState<'monitoring' | 'flatline' | 'saved' | 'dead'>('monitoring');
    const [ecgOffset, setEcgOffset] = useState(0);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const deadlineRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const rafRef = useRef<number | null>(null);

    const monitorMsg = useMemo(() => {
        const msgs = [
            'A monitorizar o Gabriel...',
            'O Gabriel está estável... por agora.',
            'Sinais vitais OK. Mantém-te atenta...',
            'ECG a correr. Não tires os olhos...',
        ];
        return msgs[Math.floor(Math.random() * msgs.length)];
    }, []);

    const deadMsg = useMemo(() => {
        const msgs = [
            '💀 O Gabriel morreu. Sem date.',
            '💀 RIP Gabriel. O date era para ser lindo.',
            '💀 Foste muito lenta. Coitado do Gabriel.',
        ];
        return msgs[Math.floor(Math.random() * msgs.length)];
    }, []);

    const successMsg = useMemo(() => {
        const msgs = [
            '✅ Reflexos rápidos! O Gabriel volta a respirar.',
            '✅ Salvaste-o! Que médica. O date está mais perto.',
            '✅ Desfibrilhação a tempo! O Gabriel deve-te a vida.',
        ];
        return msgs[Math.floor(Math.random() * msgs.length)];
    }, []);

    const failMsg = useMemo(() => {
        const msgs = [
            '❌ Demoraste demais. RIP.',
            '❌ 3 segundos era tempo mais que suficiente...',
            '❌ O Gabriel precisava de ti e tu falhaste.',
        ];
        return msgs[Math.floor(Math.random() * msgs.length)];
    }, []);

    // Random delay before flatline (3-7 seconds)
    useEffect(() => {
        const delay = 3000 + Math.random() * 4000;
        timerRef.current = setTimeout(() => {
            setState('flatline');
            // 3 second window to defibrillate
            deadlineRef.current = setTimeout(() => {
                setState('dead');
                setTimeout(() => onComplete(false), 2000);
            }, 3000);
        }, delay);

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
            if (deadlineRef.current) clearTimeout(deadlineRef.current);
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [onComplete]);

    // Draw ECG
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const w = canvas.width;
        const h = canvas.height;
        const midY = h / 2;

        const draw = () => {
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, w, h);

            ctx.strokeStyle = state === 'flatline' || state === 'dead' ? '#FF453A' : '#34c759';
            ctx.lineWidth = 2;
            ctx.beginPath();

            for (let x = 0; x < w; x++) {
                let y: number;
                if (state === 'flatline' || state === 'dead') {
                    // Flatline
                    y = midY;
                } else {
                    // Normal sinus-like ECG
                    const t = (x + ecgOffset) * 0.05;
                    const cycle = t % (Math.PI * 2);
                    if (cycle > 2.8 && cycle < 3.2) {
                        y = midY - 40 * Math.sin((cycle - 2.8) * (Math.PI / 0.4)); // QRS spike
                    } else if (cycle > 1.5 && cycle < 2.0) {
                        y = midY - 8 * Math.sin((cycle - 1.5) * (Math.PI / 0.5)); // P wave
                    } else {
                        y = midY;
                    }
                }
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // Grid lines
            ctx.strokeStyle = 'rgba(255,255,255,0.05)';
            ctx.lineWidth = 0.5;
            for (let gy = 0; gy < h; gy += 20) {
                ctx.beginPath();
                ctx.moveTo(0, gy);
                ctx.lineTo(w, gy);
                ctx.stroke();
            }

            setEcgOffset(prev => prev + 2);
            rafRef.current = requestAnimationFrame(draw);
        };

        rafRef.current = requestAnimationFrame(draw);
        return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    }, [state]);

    const handleDefibrillate = () => {
        if (state !== 'flatline') return;
        if (deadlineRef.current) clearTimeout(deadlineRef.current);
        setState('saved');
        setTimeout(() => onComplete(true), 2000);
    };

    return (
        <div className="rpg-phase defib-phase">
            <div className="phase-badge">FASE 3 — MONITORIZAÇÃO</div>
            <h2 className="phase-title">
                {state === 'monitoring' && monitorMsg}
                {state === 'flatline' && '⚠️ PARAGEM CARDÍACA! DESFIBRILHA!'}
                {state === 'saved' && '💚 Ritmo sinusal restabelecido!'}
                {state === 'dead' && deadMsg}
            </h2>

            <div className="ecg-monitor">
                <canvas ref={canvasRef} width={320} height={120} />
                <div className="ecg-label">
                    {state === 'monitoring' && 'FC: 82 bpm — Ritmo Sinusal'}
                    {state === 'flatline' && 'FC: 0 bpm — ASSISTOLIA'}
                    {state === 'saved' && 'FC: 75 bpm — Ritmo Sinusal'}
                    {state === 'dead' && '---'}
                </div>
            </div>

            {state === 'flatline' && (
                <button className="defib-btn pulse" onClick={handleDefibrillate}>
                    ⚡ DESFIBRILHAR
                </button>
            )}

            {(state === 'saved' || state === 'dead') && (
                <div className={`phase-feedback ${state === 'saved' ? 'ok' : 'fail'}`}>
                    {state === 'saved' ? successMsg : failMsg}
                </div>
            )}
        </div>
    );
}
