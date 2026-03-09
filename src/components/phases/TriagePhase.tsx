import { useState, useMemo } from 'react';

interface TriagePhaseProps {
    onComplete: (passed: boolean) => void;
}

interface Question {
    scenario: string;
    desc: string;
    options: string[];
    correct: number;
    successMsg: string;
    failMsg: string;
}

const QUESTIONS: Question[] = [
    {
        scenario: 'O Gabriel caiu no meio da rua',
        desc: 'Está no chão, pálido, com dor torácica e a suar como se tivesse corrido uma maratona (ele nunca corre). Qual é a prioridade?',
        options: [
            'Ligar à mãe dele',
            'Avaliar estado de consciência e sinais vitais',
            'Dar-lhe um café para animar',
            'Tirar uma selfie para o Instagram',
        ],
        correct: 1,
        successMsg: '✅ Boa! Avaliar consciência e sinais vitais é sempre o primeiro passo. A mãe pode esperar.',
        failMsg: '❌ A prioridade é SEMPRE avaliar consciência e sinais vitais. O Instagram pode esperar.',
    },
    {
        scenario: 'O Gabriel desmaiou no cinema',
        desc: 'Caiu da cadeira durante o filme. Está inconsciente, com pulso fraco. Quem chamou a ambulância foi a senhora do lado que achou que ele estava a dormir. O que fazes primeiro?',
        options: [
            'Verificar se está a respirar e posicioná-lo em PLS',
            'Atirar-lhe pipocas à cara para ver se acorda',
            'Esperar que o filme acabe para não incomodar ninguém',
            'Pedir o reembolso do bilhete',
        ],
        correct: 0,
        successMsg: '✅ Correto! Verificar respiração e posição lateral de segurança. O bilhete não tem reembolso anyway.',
        failMsg: '❌ A resposta certa era verificar a respiração e colocar em PLS. As pipocas não são material médico.',
    },
    {
        scenario: 'O Gabriel queixou-se de dor forte no peito',
        desc: 'Precordialgia opressiva com irradiação para o MSE, diaforético, dispneico. Tu és a futura doutora dele. Qual a abordagem semiológica prioritária?',
        options: [
            'Auscultar o coração e palpar os pulsos periféricos',
            'Pedir uma TAC torácica de urgência',
            'Dar Paracetamol 1g e mandar dormir',
            'Dizer "não é nada, é gases" e continuar o date',
        ],
        correct: 0,
        successMsg: '✅ Perfeito! Auscultação cardíaca e palpação dos pulsos são a prioridade semiológica. Boa doutora.',
        failMsg: '❌ Errado. A auscultação e palpação vêm primeiro. "É gases" não é diagnóstico válido.',
    },
    {
        scenario: 'O Gabriel está com febre de 39.5°C',
        desc: 'Tremores, calafrios, queixa-se que vai morrer (dramaticamente, como sempre). Qual é a primeira coisa a fazer no exame objetivo?',
        options: [
            'Medir a frequência cardíaca e a tensão arterial',
            'Dar-lhe um banho de água fria (estilo filme)',
            'Ignorar porque ele é dramático',
            'Pesquisar os sintomas no Google',
        ],
        correct: 0,
        successMsg: '✅ Certo! Monitorizar FC e TA é fundamental para avaliar a gravidade. O Google não tem diploma.',
        failMsg: '❌ O primeiro passo é sempre medir sinais vitais. WebMD não é fonte fidedigna.',
    },
    {
        scenario: 'O Gabriel engasgou-se no jantar',
        desc: 'Estava a falar de boca cheia (como sempre) e agora tem dificuldade respiratória, está cianótico e a tossir fraco. O que fazes?',
        options: [
            'Dar-lhe água para empurrar',
            'Esperar que passe sozinho',
            'Aplicar compressões abdominais (Manobra de Heimlich)',
            'Bater-lhe nas costas... com vontade',
        ],
        correct: 2,
        successMsg: '✅ Manobra de Heimlich! A obstrutiva grave precisa de compressões abdominais. Salvaste o jantar.',
        failMsg: '❌ Com tosse ineficaz e cianose, a Manobra de Heimlich é o procedimento correto.',
    },
];

export function TriagePhase({ onComplete }: TriagePhaseProps) {
    const question = useMemo(() => QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)], []);
    const [selected, setSelected] = useState<number | null>(null);
    const [answered, setAnswered] = useState(false);

    const handleAnswer = (index: number) => {
        if (answered) return;
        setSelected(index);
        setAnswered(true);
        setTimeout(() => onComplete(index === question.correct), 1800);
    };

    return (
        <div className="rpg-phase">
            <div className="phase-badge">FASE 1 — TRIAGEM</div>
            <h2 className="phase-title">{question.scenario}</h2>
            <p className="phase-desc">{question.desc}</p>

            <div className="options-list">
                {question.options.map((opt, i) => {
                    let className = 'option-btn';
                    if (answered && i === question.correct) className += ' correct';
                    else if (answered && i === selected && i !== question.correct) className += ' wrong';

                    return (
                        <button key={i} className={className} onClick={() => handleAnswer(i)}>
                            <span className="option-letter">{String.fromCharCode(65 + i)}</span>
                            {opt}
                        </button>
                    );
                })}
            </div>

            {answered && (
                <div className={`phase-feedback ${selected === question.correct ? 'ok' : 'fail'}`}>
                    {selected === question.correct ? question.successMsg : question.failMsg}
                </div>
            )}
        </div>
    );
}
