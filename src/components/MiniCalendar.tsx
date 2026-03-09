import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DateChallenge } from '../lib/supabase';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface MiniCalendarProps {
    allDates: DateChallenge[];
}

const DAYS_PT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MONTHS_PT = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export function MiniCalendar({ allDates }: MiniCalendarProps) {
    const [viewDate, setViewDate] = useState(new Date());
    const [selectedDay, setSelectedDay] = useState<string | null>(null);

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const prevMonth = () => { setViewDate(new Date(year, month - 1, 1)); setSelectedDay(null); };
    const nextMonth = () => { setViewDate(new Date(year, month + 1, 1)); setSelectedDay(null); };

    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    const getDateStr = (day: number) =>
        `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const getDatesForDay = (dateStr: string) =>
        allDates.filter(d => d.date_time.startsWith(dateStr));

    // Find the next upcoming date (pending or confirmed, in the future)
    const now = new Date();
    const upcoming = allDates
        .filter(d => new Date(d.date_time) >= now)
        .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime());
    const nextDate = upcoming.length > 0 ? upcoming[0] : null;

    const selectedDates = selectedDay ? getDatesForDay(selectedDay) : [];

    return (
        <div className="ios-calendar">
            {/* Next date banner */}
            {nextDate && (
                <div className="cal-next-date">
                    <span className="cal-next-label">Próximo date</span>
                    <span className="cal-next-title">{nextDate.title}</span>
                    <span className="cal-next-time">
                        {format(new Date(nextDate.date_time), "EEEE, d 'de' MMMM 'às' HH:mm", { locale: ptBR })}
                    </span>
                    <span className={`cal-next-status ${nextDate.status}`}>
                        {nextDate.status === 'pending' ? 'Pendente' : 'Confirmado'}
                    </span>
                </div>
            )}

            <div className="cal-header">
                <button onClick={prevMonth} className="cal-nav"><ChevronLeft size={20} /></button>
                <span className="cal-month">{MONTHS_PT[month]} {year}</span>
                <button onClick={nextMonth} className="cal-nav"><ChevronRight size={20} /></button>
            </div>

            <div className="cal-grid">
                {DAYS_PT.map((d, i) => (
                    <div key={`h-${i}`} className="cal-cell cal-day-header">{d}</div>
                ))}
                {cells.map((day, i) => {
                    if (day === null) return <div key={`e-${i}`} className="cal-cell" />;

                    const dateStr = getDateStr(day);
                    const isToday = dateStr === todayStr;
                    const dayDates = getDatesForDay(dateStr);
                    const hasPending = dayDates.some(d => d.status === 'pending');
                    const hasConfirmed = dayDates.some(d => d.status === 'confirmed');
                    const isSelected = selectedDay === dateStr;

                    let className = 'cal-cell cal-day';
                    if (isToday) className += ' today';
                    if (isSelected) className += ' selected';
                    if (dayDates.length > 0) className += ' has-event';

                    return (
                        <div
                            key={`d-${i}`}
                            className={className}
                            onClick={() => dayDates.length > 0 ? setSelectedDay(isSelected ? null : dateStr) : undefined}
                        >
                            {day}
                            {(hasPending || hasConfirmed) && (
                                <span className={`cal-dot ${hasConfirmed ? 'confirmed' : 'pending'}`} />
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Day detail popup when tapping a day with events */}
            {selectedDay && selectedDates.length > 0 && (
                <div className="cal-day-detail">
                    {selectedDates.map(d => (
                        <div key={d.id} className="cal-detail-item">
                            <span className={`cal-detail-dot ${d.status}`} />
                            <div>
                                <div className="cal-detail-title">{d.title}</div>
                                <div className="cal-detail-time">
                                    {format(new Date(d.date_time), "HH:mm")} · {d.status === 'pending' ? 'Pendente' : 'Confirmado'}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <div className="cal-legend">
                <span><span className="cal-dot pending" /> Pendente</span>
                <span><span className="cal-dot confirmed" /> Confirmado</span>
            </div>
        </div>
    );
}
