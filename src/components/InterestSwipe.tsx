import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
    Heart,
    Loader2,
    PartyPopper,
    Sparkles,
    X
} from 'lucide-react';
import './swipe.css';

interface SwipeProps {
    currentUser: string;
}

type UnifiedTopic = {
    id: string;
    type: 'swipe' | 'this_or_that';
    category: string;
    title?: string;
    emoji?: string;
    colorA?: string;
    colorB?: string;
    option_a?: string;
    option_b?: string;
    color_a?: string;
    color_b?: string;
};

type UserChoice = 'YES' | 'NO' | 'A' | 'B';

type FeedbackData = {
    tone: 'match' | 'aligned' | 'clash';
    title: string;
    message: string;
    emoji: React.ReactNode;
};

type StatsSummary = {
    totalAnswered: number;
    bothAnswered: number;
    waitingOnPartner: number;
    interestMatches: number;
    samePageCount: number;
    clashes: number;
    compatibility: number;
    revealedTopics: Array<{
        id: string;
        title: string;
        category: string;
        status: 'match' | 'aligned' | 'clash';
        detail: string;
    }>;
};

const EMPTY_STATS: StatsSummary = {
    totalAnswered: 0,
    bothAnswered: 0,
    waitingOnPartner: 0,
    interestMatches: 0,
    samePageCount: 0,
    clashes: 0,
    compatibility: 0,
    revealedTopics: []
};

const STATIC_INTERESTS: UnifiedTopic[] = [
    { id: 'sushi', title: 'Sushi', emoji: '🍣', colorA: '#ff9a9e', colorB: '#fecfef', category: 'Comida', type: 'swipe' },
    { id: 'pizza-ananas', title: 'Pizza com Ananás', emoji: '🍍', colorA: '#f6d365', colorB: '#fda085', category: 'Comida', type: 'swipe' },
    { id: 'filmes-terror', title: 'Filmes de Terror', emoji: '👻', colorA: '#434343', colorB: '#000000', category: 'Filmes', type: 'swipe' },
    { id: 'acampar', title: 'Acampar no Frio', emoji: '⛺', colorA: '#0f2027', colorB: '#203a43', category: 'Viagens', type: 'swipe' },
    { id: 'planear-tudo', title: 'Planear Roteirinhos', emoji: '📋', colorA: '#fdfbfb', colorB: '#ebedee', category: 'Personalidade', type: 'swipe' },
];

function shuffle<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function isUuidLike(value: string) {
    return value.length > 20;
}

function getTopicLabel(topic: UnifiedTopic) {
    if (topic.type === 'this_or_that') {
        return topic.title || `${topic.option_a || 'A'} vs ${topic.option_b || 'B'}`;
    }
    return topic.title || topic.id;
}

function getChoiceLabel(topic: UnifiedTopic, choice: UserChoice | null) {
    if (!choice) return 'Sem resposta';
    if (topic.type === 'this_or_that') {
        return choice === 'A' ? topic.option_a || 'Opção A' : topic.option_b || 'Opção B';
    }
    return choice === 'YES' ? 'Gostou' : 'Passou';
}

async function getUserChoices(userName: string) {
    const [{ data: responses }, { data: legacySwipes }] = await Promise.all([
        supabase.from('game_responses').select('topic_id, selected_option').eq('user_name', userName),
        supabase.from('swipes').select('idea_id, liked').eq('user_name', userName)
    ]);

    const choices = new Map<string, UserChoice>();

    (responses || []).forEach((response) => {
        if (response.topic_id && response.selected_option) {
            choices.set(response.topic_id, response.selected_option as UserChoice);
        }
    });

    (legacySwipes || []).forEach((swipe) => {
        if (swipe.idea_id) {
            choices.set(swipe.idea_id, swipe.liked ? 'YES' : 'NO');
        }
    });

    return choices;
}

export function InterestSwipe({ currentUser }: SwipeProps) {
    const [queue, setQueue] = useState<UnifiedTopic[]>([]);
    const [loading, setLoading] = useState(true);
    const [statsLoading, setStatsLoading] = useState(false);
    const [stats, setStats] = useState<StatsSummary>(EMPTY_STATS);
    const [showStats, setShowStats] = useState(false);

    const [dragX, setDragX] = useState(0);
    const [dragging, setDragging] = useState(false);
    const [exiting, setExiting] = useState<'left' | 'right' | null>(null);

    const [showFeedback, setShowFeedback] = useState(false);
    const [feedbackData, setFeedbackData] = useState<FeedbackData | null>(null);

    const startX = useRef(0);
    const cardRef = useRef<HTMLDivElement>(null);
    const catalogRef = useRef<UnifiedTopic[]>([]);

    const otherUser = currentUser === 'Bia' ? 'Gabriel' : 'Bia';

    useEffect(() => {
        void loadMegaQueue();
    }, [currentUser]);

    useEffect(() => {
        const channel = supabase
            .channel(`swipe-stats:${currentUser}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'swipes' }, () => {
                void refreshStats();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'game_responses' }, () => {
                void refreshStats();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [currentUser, otherUser]);

    const loadMegaQueue = async () => {
        setLoading(true);

        const [{ data: responses }, { data: legacySwipes }, { data: dbTopics }] = await Promise.all([
            supabase.from('game_responses').select('topic_id').eq('user_name', currentUser),
            supabase.from('swipes').select('idea_id').eq('user_name', currentUser),
            supabase.from('game_topics').select('*')
        ]);

        const answeredIds = new Set([
            ...(responses || []).map((response) => response.topic_id),
            ...(legacySwipes || []).map((swipe) => swipe.idea_id)
        ]);

        let allTopics: UnifiedTopic[] = [];

        if (dbTopics) {
            const formattedTopics: UnifiedTopic[] = dbTopics.map((topic) => ({
                id: topic.id,
                type: topic.category === 'this_or_that' ? 'this_or_that' : 'swipe',
                category: topic.category === 'this_or_that' ? 'Dilema' : topic.category,
                title: topic.title,
                emoji: topic.emoji,
                option_a: topic.option_a,
                option_b: topic.option_b,
                color_a: topic.color_a,
                color_b: topic.color_b,
                colorA: topic.color_a,
                colorB: topic.color_b
            }));
            allTopics = [...allTopics, ...formattedTopics];
        }

        allTopics = [...allTopics, ...STATIC_INTERESTS];
        catalogRef.current = allTopics;

        const remaining = allTopics.filter((topic) => !answeredIds.has(topic.id));
        setQueue(shuffle(remaining));
        setLoading(false);

        await refreshStats(allTopics);
    };

    const refreshStats = async (catalogOverride?: UnifiedTopic[]) => {
        setStatsLoading(true);

        const topics = catalogOverride || catalogRef.current;
        const topicMap = new Map(topics.map((topic) => [topic.id, topic]));

        const [myChoices, partnerChoices] = await Promise.all([
            getUserChoices(currentUser),
            getUserChoices(otherUser)
        ]);

        const totalAnswered = myChoices.size;
        const bothAnsweredIds = [...myChoices.keys()].filter((topicId) => partnerChoices.has(topicId));

        const revealedTopics = bothAnsweredIds.map((topicId) => {
            const topic = topicMap.get(topicId) || {
                id: topicId,
                type: 'swipe' as const,
                category: 'Tema',
                title: topicId
            };

            const myChoice = myChoices.get(topicId) || null;
            const partnerChoice = partnerChoices.get(topicId) || null;
            const sameChoice = myChoice === partnerChoice;
            const interestMatch = topic.type === 'swipe' && myChoice === 'YES' && partnerChoice === 'YES';
            const status: StatsSummary['revealedTopics'][number]['status'] = interestMatch
                ? 'match'
                : sameChoice
                    ? 'aligned'
                    : 'clash';

            let detail = '';
            if (interestMatch) {
                detail = `Tu e ${otherUser} curtiram isto.`;
            } else if (sameChoice) {
                detail = topic.type === 'swipe'
                    ? `Os dois passaram.`
                    : `Os dois escolheram ${getChoiceLabel(topic, myChoice)}.`;
            } else {
                detail = `Tu: ${getChoiceLabel(topic, myChoice)} • ${otherUser}: ${getChoiceLabel(topic, partnerChoice)}`;
            }

            return {
                id: topicId,
                title: getTopicLabel(topic),
                category: topic.category,
                status,
                detail
            };
        });

        const interestMatches = revealedTopics.filter((topic) => topic.status === 'match').length;
        const samePageCount = revealedTopics.filter((topic) => topic.status === 'match' || topic.status === 'aligned').length;
        const clashes = revealedTopics.filter((topic) => topic.status === 'clash').length;
        const bothAnswered = revealedTopics.length;

        setStats({
            totalAnswered,
            bothAnswered,
            waitingOnPartner: Math.max(totalAnswered - bothAnswered, 0),
            interestMatches,
            samePageCount,
            clashes,
            compatibility: bothAnswered > 0 ? Math.round((samePageCount / bothAnswered) * 100) : 0,
            revealedTopics: revealedTopics.slice(0, 8)
        });

        setStatsLoading(false);
    };

    const handleSwipe = async (direction: 'left' | 'right') => {
        const current = queue[0];
        if (!current || exiting || showFeedback) return;

        setExiting(direction);

        const myChoice: UserChoice = current.type === 'swipe'
            ? direction === 'right' ? 'YES' : 'NO'
            : direction === 'left' ? 'A' : 'B';

        if (isUuidLike(current.id)) {
            await supabase.from('game_responses').upsert({
                topic_id: current.id,
                user_name: currentUser,
                selected_option: myChoice
            });
        } else {
            await supabase.from('swipes').upsert({
                idea_id: current.id,
                user_name: currentUser,
                liked: myChoice === 'YES'
            });
        }

        let partnerChoice: UserChoice | null = null;

        if (isUuidLike(current.id)) {
            const { data } = await supabase.from('game_responses')
                .select('selected_option')
                .eq('topic_id', current.id)
                .eq('user_name', otherUser)
                .single();

            if (data?.selected_option) {
                partnerChoice = data.selected_option as UserChoice;
            }
        } else {
            const { data } = await supabase.from('swipes')
                .select('liked')
                .eq('idea_id', current.id)
                .eq('user_name', otherUser)
                .single();

            if (typeof data?.liked === 'boolean') {
                partnerChoice = data.liked ? 'YES' : 'NO';
            }
        }

        await refreshStats();

        const popupDuration = partnerChoice ? 2200 : 500;

        if (partnerChoice) {
            const sameChoice = myChoice === partnerChoice;
            const interestMatch = current.type === 'swipe' && myChoice === 'YES' && partnerChoice === 'YES';

            let feedback: FeedbackData;

            if (interestMatch) {
                feedback = {
                    tone: 'match',
                    title: "It's a Match!",
                    message: `${otherUser} também gostou de ${current.title}.`,
                    emoji: <PartyPopper size={48} />
                };
            } else if (sameChoice) {
                feedback = {
                    tone: 'aligned',
                    title: 'Mesma vibe',
                    message: current.type === 'swipe'
                        ? `Os dois passaram ${current.title}.`
                        : `Os dois escolheram ${getChoiceLabel(current, myChoice)}.`,
                    emoji: <Sparkles size={48} />
                };
            } else {
                feedback = {
                    tone: 'clash',
                    title: 'Opiniões divididas',
                    message: `${otherUser}: ${getChoiceLabel(current, partnerChoice)}`,
                    emoji: <X size={48} />
                };
            }

            setFeedbackData(feedback);
            setShowFeedback(true);
        }

        setTimeout(() => {
            setQueue((previousQueue) => previousQueue.slice(1));
            setExiting(null);
            setDragX(0);
            setShowFeedback(false);
            setFeedbackData(null);
        }, popupDuration);
    };

    const onStart = (clientX: number) => {
        startX.current = clientX;
        setDragging(true);
    };

    const onMove = (clientX: number) => {
        if (dragging) {
            setDragX(clientX - startX.current);
        }
    };

    const onEnd = () => {
        setDragging(false);
        if (Math.abs(dragX) > 100) {
            void handleSwipe(dragX > 0 ? 'right' : 'left');
        } else {
            setDragX(0);
        }
    };

    const getCardStyle = () => {
        if (exiting === 'right') {
            return { transform: 'translateX(150vw) rotate(25deg)', opacity: 0, transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)' };
        }
        if (exiting === 'left') {
            return { transform: 'translateX(-150vw) rotate(-25deg)', opacity: 0, transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)' };
        }
        if (dragX !== 0) {
            const rotate = dragX * 0.05;
            return { transform: `translateX(${dragX}px) rotate(${rotate}deg)`, transition: dragging ? 'none' : 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)' };
        }
        return { transform: 'translateX(0) rotate(0deg)', transition: 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)' };
    };

    if (loading) {
        return (
            <div className="unified-swipe-screen centered">
                <Loader2 className="spinning" size={40} />
                <p className="loading-text">A baralhar cartas mágicas...</p>
            </div>
        );
    }

    if (queue.length === 0) {
        return (
            <div className="unified-swipe-screen centered empty-state-dark">
                <Sparkles size={60} color="#E5A00D" />
                <h2>Tudo Deslizado!</h2>
                <p>A tua pilha de cartas acabou por agora.</p>
                <button className="ios-pill-btn" onClick={() => void loadMegaQueue()}>Baralhar Novamente</button>
            </div>
        );
    }

    const current = queue[0];
    const next = queue[1];

    let stampLeft = '';
    let stampRight = '';

    if (current.type === 'swipe') {
        stampLeft = 'NO ❌';
        stampRight = 'YES ❤️';
    } else {
        stampLeft = current.option_a?.split(' ')[0] || 'OPÇÃO A';
        stampRight = current.option_b?.split(' ')[0] || 'OPÇÃO B';
    }

    const showLeftStamp = dragX < -40;
    const showRightStamp = dragX > 40;

    return (
        <div className="unified-swipe-screen">
            <div className="swipe-top-bar">
                <h1 className="swipe-header-title">Descobrir</h1>
                <button className="swipe-stats-btn" onClick={() => setShowStats(true)}>
                    <span>📊</span>
                    <span>Estatísticas</span>
                </button>
            </div>

            <div className="mega-stack-container">
                {next && !showFeedback && (
                    <div className={`mega-card next-card type-${next.type}`}>
                        <div className="mega-card-bg" style={{ background: next.type === 'swipe' ? `linear-gradient(135deg, ${next.colorA}, ${next.colorB})` : '#2C2C2E' }} />
                    </div>
                )}

                {current && !showFeedback && (
                    <div
                        className={`mega-card type-${current.type}`}
                        style={getCardStyle()}
                        ref={cardRef}
                        onTouchStart={(event) => onStart(event.touches[0].clientX)}
                        onTouchMove={(event) => onMove(event.touches[0].clientX)}
                        onTouchEnd={onEnd}
                        onMouseDown={(event) => onStart(event.clientX)}
                        onMouseMove={(event) => {
                            if (dragging) {
                                onMove(event.clientX);
                            }
                        }}
                        onMouseUp={onEnd}
                        onMouseLeave={() => {
                            if (dragging) {
                                onEnd();
                            }
                        }}
                    >
                        <div
                            className="mega-card-bg"
                            style={{
                                background: current.type === 'swipe'
                                    ? `linear-gradient(160deg, ${current.colorA}, ${current.colorB})`
                                    : '#1C1C1E'
                            }}
                        />

                        {current.type === 'swipe' && (
                            <div className="card-content-swipe">
                                <span className="card-category-pill">{current.category}</span>
                                <div className="card-emoji-giant">{current.emoji}</div>
                                <h3 className="card-title-bottom">{current.title}</h3>
                            </div>
                        )}

                        {current.type === 'this_or_that' && (
                            <div className="card-content-tot">
                                <span className="tot-category-label">{current.title}</span>

                                <div className="tot-split-vertical">
                                    <div className="tot-half top-half" style={{ backgroundColor: current.color_a || '#3A3A3C' }}>
                                        <p>{current.option_a}</p>
                                    </div>
                                    <div className="tot-vs-divider">VS</div>
                                    <div className="tot-half bottom-half" style={{ backgroundColor: current.color_b || '#48484A' }}>
                                        <p>{current.option_b}</p>
                                    </div>
                                </div>

                                <div className="tot-hint-footer">
                                    <span>👈 {current.option_a?.split(' ')[0]}</span>
                                    <span>{current.option_b?.split(' ')[0]} 👉</span>
                                </div>
                            </div>
                        )}

                        <div className={`mega-stamp stamp-left ${showLeftStamp ? 'visible' : ''}`}>{stampLeft}</div>
                        <div className={`mega-stamp stamp-right ${showRightStamp ? 'visible' : ''}`}>{stampRight}</div>
                    </div>
                )}

                {showFeedback && feedbackData && (
                    <div className={`feedback-pop ${feedbackData.tone}`}>
                        <div className="feedback-icon-bounce">{feedbackData.emoji}</div>
                        <h2 className="feedback-title">{feedbackData.title}</h2>
                        <p className="feedback-sub">{feedbackData.message}</p>
                    </div>
                )}
            </div>

            {!showFeedback && queue.length > 0 && (
                <div className="swipe-action-dock">
                    <button className="ios-circle-btn nope" onClick={() => void handleSwipe('left')}>
                        <X size={28} />
                    </button>
                    <p className="queue-counter">{queue.length} left</p>
                    <button className="ios-circle-btn like" onClick={() => void handleSwipe('right')}>
                        <Heart size={28} />
                    </button>
                </div>
            )}

            {showStats && (
                <div className="stats-overlay" onClick={() => setShowStats(false)}>
                    <div className="stats-modal" onClick={(event) => event.stopPropagation()}>
                        <div className="stats-modal-header">
                            <div>
                                <h2>Nosso raio-x</h2>
                                <p>O que já descobriram no swipe.</p>
                            </div>
                            <button className="stats-close-btn" onClick={() => setShowStats(false)}>
                                <X size={20} />
                            </button>
                        </div>

                        <div className="stats-grid">
                            <div className="stats-card highlight">
                                <span>Matches</span>
                                <strong>{stats.interestMatches}</strong>
                                <small>os dois curtiram</small>
                            </div>
                            <div className="stats-card">
                                <span>Compatibilidade</span>
                                <strong>{stats.compatibility}%</strong>
                                <small>mesma resposta</small>
                            </div>
                            <div className="stats-card">
                                <span>Pendentes</span>
                                <strong>{stats.waitingOnPartner}</strong>
                                <small>à espera do outro</small>
                            </div>
                            <div className="stats-card">
                                <span>Clashes</span>
                                <strong>{stats.clashes}</strong>
                                <small>opiniões divididas</small>
                            </div>
                        </div>

                        <div className="stats-summary-bar">
                            <span>{stats.totalAnswered} respostas tuas</span>
                            <span>{stats.bothAnswered} temas já revelados</span>
                            <span>{stats.samePageCount} em sintonia</span>
                        </div>

                        <div className="stats-results-list">
                            <div className="stats-section-title">
                                <h3>Temas já revelados</h3>
                                {statsLoading && <Loader2 className="spinning" size={16} />}
                            </div>

                            {stats.revealedTopics.length === 0 && !statsLoading && (
                                <div className="stats-empty">
                                    Ainda não há temas revelados pelos dois.
                                </div>
                            )}

                            {stats.revealedTopics.map((topic) => (
                                <div key={topic.id} className={`stats-result-item ${topic.status}`}>
                                    <div>
                                        <p className="stats-result-title">{topic.title}</p>
                                        <p className="stats-result-meta">{topic.category}</p>
                                    </div>
                                    <div className="stats-result-side">
                                        <span className={`stats-badge ${topic.status}`}>
                                            {topic.status === 'match' ? 'MATCH' : topic.status === 'aligned' ? 'ALINHADOS' : 'CLASH'}
                                        </span>
                                        <small>{topic.detail}</small>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
