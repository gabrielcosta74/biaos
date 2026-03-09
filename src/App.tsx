import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import type { Note, DateChallenge } from './lib/supabase';
import { NotesList } from './components/NotesList';
import { NoteEditor } from './components/NoteEditor';
import { Dashboard } from './components/Dashboard';
import { StoryMode } from './components/StoryMode';
import { MedicalRPG } from './components/MedicalRPG';
import { SpinWheel } from './components/SpinWheel';
import { InterestSwipe } from './components/InterestSwipe';
import { DailyQuestion } from './components/DailyQuestion';
import { ProfileModal } from './components/ProfileModal';
import { FileText, Calendar, PenSquare, LogOut, Dices, Heart, MessageCircleHeart, UserCircle } from 'lucide-react';
import './app.layout.css';
import './arcade.css';

export default function App() {
  const [currentUser, setCurrentUser] = useState<'Bia' | 'Gabriel' | null>(null);

  // Realtime Data
  const [notes, setNotes] = useState<Note[]>([]);
  const [dates, setDates] = useState<DateChallenge[]>([]);

  // Navigation State
  const [activeTab, setActiveTab] = useState<'notes' | 'dates' | 'roda' | 'swipe' | 'daily'>('notes');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Dates Navigation overrides tab when gaming
  const [dateView, setDateView] = useState<'dashboard' | 'story' | 'game'>('dashboard');
  const [activeDateId, setActiveDateId] = useState<string | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('@biaos_user') as 'Bia' | 'Gabriel' | null;
    if (savedUser) setCurrentUser(savedUser);

    fetchNotes();
    fetchDates();

    const notesChannel = supabase
      .channel('public:notes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notes' }, (payload) => {
        if (payload.eventType === 'INSERT') setNotes(p => [payload.new as Note, ...p]);
        else if (payload.eventType === 'UPDATE') setNotes(p => p.map(n => n.id === payload.new.id ? payload.new as Note : n));
        else if (payload.eventType === 'DELETE') setNotes(p => p.filter(n => n.id !== payload.old.id));
      })
      .subscribe();

    const datesChannel = supabase
      .channel('public:dates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dates' }, (payload) => {
        if (payload.eventType === 'INSERT') setDates(p => [payload.new as DateChallenge, ...p]);
        else if (payload.eventType === 'UPDATE') setDates(p => p.map(d => d.id === payload.new.id ? payload.new as DateChallenge : d));
        else if (payload.eventType === 'DELETE') setDates(p => p.filter(d => d.id !== payload.old.id));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(notesChannel);
      supabase.removeChannel(datesChannel);
    };
  }, []);

  const fetchNotes = async () => {
    const { data } = await supabase.from('notes').select('*').order('updated_at', { ascending: false });
    if (data) setNotes(data);
  };

  const fetchDates = async () => {
    const { data } = await supabase.from('dates').select('*').order('created_at', { ascending: false });
    if (data) setDates(data);
  };

  // --- Actions ---
  const handleCreateNote = async () => {
    if (!currentUser) return;
    const { data } = await supabase.from('notes').insert([{ title: '', content: '', author: currentUser }]).select().single();
    if (data) setActiveNoteId(data.id);
  };

  const handleUpdateNote = async (id: string, updates: Partial<Note>) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, ...updates, updated_at: new Date().toISOString() } : n));
    await supabase.from('notes').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id);
  };
  const [loginName, setLoginName] = useState<'Bia' | 'Gabriel' | null>(null);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState(false);

  const PASSWORDS: Record<string, string> = { Bia: 'bia123', Gabriel: 'gabi123' };

  const handleLogin = () => {
    if (!loginName) return;
    if (password === PASSWORDS[loginName]) {
      setCurrentUser(loginName);
      localStorage.setItem('@biaos_user', loginName);
      setLoginError(false);
    } else {
      setLoginError(true);
    }
  };

  // --- Login ---
  if (!currentUser) {
    return (
      <div className="login-screen">
        <h2 className="login-logo"><span className="apple-logo"></span> bianotas</h2>
        <p style={{ color: 'var(--ios-text-secondary)', fontSize: '0.8rem', marginTop: -30, marginBottom: 30 }}>(já não te esqueces mais)</p>

        {!loginName ? (
          <>
            <button onClick={() => setLoginName('Bia')} className="login-btn">Bia</button>
            <button onClick={() => setLoginName('Gabriel')} className="login-btn">Gabriel</button>
          </>
        ) : (
          <div className="login-password-form">
            <p style={{ color: 'var(--ios-text-secondary)', marginBottom: 20 }}>Olá, {loginName}</p>
            <input
              type="password"
              value={password}
              onChange={e => { setPassword(e.target.value); setLoginError(false); }}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              placeholder="Password"
              autoFocus
              className="login-input"
            />
            {loginError && <p style={{ color: 'var(--ios-red)', fontSize: '0.85rem', marginTop: 8 }}>Password errada</p>}
            <button onClick={handleLogin} className="ios-btn-tint" style={{ width: '100%', marginTop: 15 }}>Entrar</button>
            <button onClick={() => { setLoginName(null); setPassword(''); setLoginError(false); }} style={{ width: '100%', marginTop: 10, padding: 12, color: 'var(--ios-text-secondary)', fontSize: '0.95rem' }}>Voltar</button>
          </div>
        )}
      </div>
    );
  }

  // View Resolution
  const activeNote = notes.find(n => n.id === activeNoteId);
  const activeDate = dates.find(d => d.id === activeDateId);

  // If inside a Date game, hide tabs
  if (activeTab === 'dates' && dateView !== 'dashboard' && activeDate) {
    if (dateView === 'story') {
      return <StoryMode date={activeDate} currentUser={currentUser} onProceed={() => setDateView('game')} onCancel={() => { setDateView('dashboard'); setActiveDateId(null); }} />;
    }
    if (dateView === 'game') {
      return (
        <MedicalRPG
          onWin={async () => {
            await supabase.from('dates').update({ status: 'confirmed' }).eq('id', activeDate.id);
            setDateView('dashboard'); setActiveDateId(null);
          }}
          onLose={() => { setDateView('dashboard'); setActiveDateId(null); }}
        />
      );
    }
  }

  // If inside Note Editor, hide tabs and show editor full screen
  if (activeTab === 'notes' && activeNote) {
    return <NoteEditor note={activeNote} onChange={updates => handleUpdateNote(activeNote.id, updates)} onBack={() => setActiveNoteId(null)} />;
  }

  return (
    <div className="app-container">
      {/* Main Content Area based on Tab */}
      <main className="main-view">
        <header className="ios-header ios-glass">
          <h1>{activeTab === 'notes' ? 'Anotações' : 'Dates'}</h1>
          <div className="ios-header-actions" style={{ display: 'flex', gap: '8px' }}>
            <button className="ios-btn-icon" onClick={() => setShowProfileModal(true)} aria-label="Profile">
              <UserCircle size={24} />
            </button>
            <button className="ios-btn-icon" onClick={() => {
              setCurrentUser(null); localStorage.removeItem('@biaos_user');
            }}>
              <LogOut size={24} />
            </button>
          </div>
        </header>

        {activeTab === 'notes' && (
          <NotesList notes={notes} onSelect={setActiveNoteId} onDelete={async (id: string) => { setNotes(prev => prev.filter(n => n.id !== id)); await supabase.from('notes').delete().eq('id', id); }} />
        )}

        {activeTab === 'dates' && (
          <Dashboard
            dates={dates}
            currentUser={currentUser}
            onLogout={() => { setCurrentUser(null); localStorage.removeItem('@biaos_user'); }}
            isLoading={false}
            onCreateDate={async (t: string, d: string) => { await supabase.from('dates').insert([{ title: t, date_time: d, proposed_by: currentUser, highscore_required: 10 }]); }}
            onDeleteDate={async (id: string) => { await supabase.from('dates').delete().eq('id', id); }}
            onStartChallenge={(id: string) => { setActiveDateId(id); setDateView('story'); }}
          />
        )}

        {activeTab === 'roda' && (
          <SpinWheel
            currentUser={currentUser}
            onCreateDate={(title) => {
              setActiveTab('dates');
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              tomorrow.setHours(18, 0, 0, 0);
              supabase.from('dates').insert([{ title, date_time: tomorrow.toISOString(), proposed_by: currentUser, highscore_required: 10 }]);
            }}
          />
        )}

        {activeTab === 'swipe' && <InterestSwipe currentUser={currentUser} />}
        {activeTab === 'daily' && <DailyQuestion currentUser={currentUser} />}

        {/* Floating Action Button (for Notes) */}
        {activeTab === 'notes' && (
          <button className="fab-button" onClick={handleCreateNote}>
            <PenSquare size={24} />
          </button>
        )}
      </main>

      {/* iOS Bottom Tab Bar */}
      <nav className="tab-navigator ios-glass">
        <div className={`tab-item ${activeTab === 'notes' ? 'active' : ''}`} onClick={() => setActiveTab('notes')}>
          <FileText size={24} />
          <span>Notas</span>
        </div>
        <div className={`tab-item ${activeTab === 'dates' ? 'active' : ''}`} onClick={() => setActiveTab('dates')}>
          <Calendar size={24} />
          <span>Dates</span>
        </div>
        <div className={`tab-item ${activeTab === 'roda' ? 'active' : ''}`} onClick={() => setActiveTab('roda')}>
          <Dices size={24} />
          <span>Roda</span>
        </div>
        <div className={`tab-item ${activeTab === 'swipe' ? 'active' : ''}`} onClick={() => setActiveTab('swipe')}>
          <Heart size={24} />
          <span>Swipe</span>
        </div>
        <div className={`tab-item ${activeTab === 'daily' ? 'active' : ''}`} onClick={() => setActiveTab('daily')}>
          <MessageCircleHeart size={24} />
          <span>Daily</span>
        </div>
      </nav>
      {currentUser && (
        <ProfileModal
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}
