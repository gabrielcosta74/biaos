import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Lock, Unlock } from 'lucide-react';

interface DailyQuestionProps {
    currentUser: string;
}

const QUESTIONS = [
    "Há alguma coisa que tenhas deixado de fazer por medo do que os outros iam pensar?",
    "Como é que tu demonstras afeto sem usar palavras?",
    "O que é que te faz sentir mais orgulho na pessoa em que te tornaste hoje?",
    "Qual é o valor do qual não abdicas em nenhuma circunstância (ex: lealdade, liberdade, honestidade)?",
    "Se pudesses mudar apenas uma decisão que tomaste no passado, mudarias? Ou aceitas o caminho como ele foi?",
    "Qual é o legado ou a marca que gostarias de deixar nas pessoas que passam pela tua vida?",
    "Qual é a crítica que mais te custa ouvir, mesmo que saibas que pode ser verdade?",
    "O que é que te traz paz imediata quando o mundo parece estar um caos?",
    "Qual é o teu maior medo em relação ao futuro, mesmo que não fales muito sobre isso?",
    "O que é que significa \"estar lá\" para alguém, na tua visão?",
    "Como é que costumas reagir quando as coisas não correm como planeaste?",
    "O que é que te faz sentir mais incompreendido(a) pelas outras pessoas?",
    "Se hoje fosse o teu último dia, qual seria a memória que mais gostarias de levar contigo?",
    "Qual é a lição de vida que aprendeste \"da forma mais difícil\"?",
    "Para ti, o que é que torna uma pessoa verdadeiramente \"boa\"?",
    "Qual é a pergunta que gostarias que te fizessem mais vezes, mas ninguém faz?",
    "Preferes que te digam uma verdade dolorosa ou que te protejam com uma \"mentira fofa\"?",
    "O que é que uma pessoa precisa de fazer para ganhar a tua confiança total?",
    "O que é que te dá a sensação de que o teu dia valeu realmente a pena?",
    "Qual é o erro que mais vês as pessoas cometerem em relações e que gostarias de evitar?"
];

export function DailyQuestion({ currentUser }: DailyQuestionProps) {
    const [todayQuestion, setTodayQuestion] = useState("");
    const [todayDateStr, setTodayDateStr] = useState("");
    const [profilesDict, setProfilesDict] = useState<Record<string, string>>({});

    // State
    const [myAnswer, setMyAnswer] = useState("");
    const [partnerAnswer, setPartnerAnswer] = useState<string | null>(null);
    const [isMyAnswerSubmitted, setIsMyAnswerSubmitted] = useState(false);

    // Input state
    const [inputText, setInputText] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const otherUser = currentUser === 'Bia' ? 'Gabriel' : 'Bia';

    useEffect(() => {
        // Calculate predictable question of the day based on UTC date
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        setTodayDateStr(dateStr);

        // Days since epoch to loop questions safely
        const daysSinceEpoch = Math.floor(now.getTime() / 86400000);
        const questionIndex = isNaN(daysSinceEpoch) || daysSinceEpoch < 0 ? 0 : daysSinceEpoch % QUESTIONS.length;
        setTodayQuestion(QUESTIONS[questionIndex] || "Qual é a tua memória favorita de infância?");

        // Fetch answers for today
        const fetchAnswers = async () => {
            const { data, error } = await supabase
                .from('daily_answers')
                .select('user_name, answer')
                .eq('date', dateStr);

            if (data && !error) {
                const mine = data.find(d => d.user_name === currentUser);
                const partners = data.find(d => d.user_name === otherUser);

                if (mine) {
                    setMyAnswer(mine.answer);
                    setIsMyAnswerSubmitted(true);
                }
                if (partners) {
                    setPartnerAnswer(partners.answer);
                }
            }
        };

        const fetchProfiles = async () => {
            const { data } = await supabase.from('profiles').select('user_name, avatar_url');
            if (data) {
                const pd: Record<string, string> = {};
                data.forEach(p => { pd[p.user_name] = p.avatar_url; });
                setProfilesDict(pd);
            }
        };

        fetchAnswers();
        fetchProfiles();

        // Optional: Realtime subscription for partner answering
        const subscription = supabase
            .channel('daily_answers_channel')
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'daily_answers',
                filter: `date=eq.${dateStr}`
            }, (payload) => {
                const newAnswer = payload.new as { user_name: string, answer: string };
                if (newAnswer.user_name === otherUser) {
                    setPartnerAnswer(newAnswer.answer);
                }
                if (newAnswer.user_name === currentUser) {
                    setMyAnswer(newAnswer.answer);
                    setIsMyAnswerSubmitted(true);
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, [currentUser, otherUser]);

    const handleSubmit = async () => {
        if (!inputText.trim() || isSubmitting) return;
        setIsSubmitting(true);

        const { error } = await supabase
            .from('daily_answers')
            .insert({
                date: todayDateStr,
                user_name: currentUser,
                answer: inputText.trim()
            });

        if (!error) {
            setMyAnswer(inputText.trim());
            setIsMyAnswerSubmitted(true);
        } else {
            console.error("Erro ao guardar resposta:", error);
            alert("A tabela daily_answers ainda não existe ou ocorreu um erro.");
        }

        setIsSubmitting(false);
    };

    const bothAnswered = isMyAnswerSubmitted && partnerAnswer;

    const getAvatar = (name: string) => {
        if (profilesDict[name]) return profilesDict[name];
        return name === 'Gabriel'
            ? "https://api.dicebear.com/7.x/notionists/svg?seed=Gabriel&backgroundColor=e5a00d"
            : "https://api.dicebear.com/9.x/avataaars/svg?seed=Bia&hair=longHairStraight&hairColor=a55728&skinColor=f8d25c&backgroundColor=e5a00d";
    };

    return (
        <div className="daily-view">
            <h2 className="daily-header">Daily Question 💭</h2>

            <div className="daily-hero-container">
                <span className="daily-date-badge">{new Date().toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                <h1 className="daily-hero-title">{todayQuestion}</h1>
            </div>

            {!isMyAnswerSubmitted ? (
                <div className="daily-input-container">
                    <p className="daily-subtitle">A tua resposta (secreta até ambos responderem):</p>
                    <textarea
                        className="daily-textarea ios-input"
                        placeholder="Escreve o que te vai na alma..."
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        rows={6}
                    />
                    <button
                        className={`ios-btn-tint daily-submit-btn ${!inputText.trim() ? 'disabled' : ''}`}
                        onClick={handleSubmit}
                        disabled={!inputText.trim() || isSubmitting}
                    >
                        {isSubmitting ? 'A guardar...' : <>Bloquear Resposta <Lock size={18} /></>}
                    </button>

                    {partnerAnswer && !isMyAnswerSubmitted && (
                        <div className="partner-waiting">
                            <span className="lock-icon">🔒</span>
                            <p><strong>Aconteceu!</strong> {otherUser} já respondeu a isto. Só falta a tua resposta para desbloqueares o segredo!</p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="daily-answers-container">
                    <div className="daily-answer-box mine">
                        <div className="answer-header">
                            <img src={getAvatar(currentUser)} alt="User" />
                            <span>Tu</span>
                        </div>
                        <p>{myAnswer}</p>
                    </div>

                    {!bothAnswered ? (
                        <div className="daily-answer-box locked pulse-anim">
                            <Lock size={32} color="var(--ios-text-secondary)" className="lock-icon" />
                            <p><strong>{otherUser}</strong> ainda não respondeu.</p>
                            <span className="tiny-hint">As respostas só são reveladas quando ambos participarem.</span>
                        </div>
                    ) : (
                        <div className="daily-answer-box partners slide-down">
                            <div className="answer-header">
                                <img src={getAvatar(otherUser)} alt="Partner" />
                                <span>{otherUser}</span>
                                <Unlock size={16} className="unlock-badge" />
                            </div>
                            <p>{partnerAnswer}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
