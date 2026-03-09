import { useState, useRef, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, Upload, Check } from 'lucide-react';

interface ProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentUser: string;
}

export function ProfileModal({ isOpen, onClose, currentUser }: ProfileModalProps) {
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            loadProfile();
        }
    }, [isOpen]);

    const loadProfile = async () => {
        const { data } = await supabase.from('profiles').select('avatar_url').eq('user_name', currentUser).single();
        if (data?.avatar_url) {
            setAvatarUrl(data.avatar_url);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 300;
                const MAX_HEIGHT = 300;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                setAvatarUrl(dataUrl);
            };
            if (event.target?.result) {
                img.src = event.target.result as string;
            }
        };
        reader.readAsDataURL(file);
    };

    const saveProfile = async () => {
        if (!avatarUrl) return;
        setIsSaving(true);
        const { error } = await supabase
            .from('profiles')
            .upsert({ user_name: currentUser, avatar_url: avatarUrl });
        setIsSaving(false);
        if (!error) {
            onClose();
        }
    };

    if (!isOpen) return null;

    // Default avatars matching the ones used elsewhere
    const defaultAvatar = currentUser === 'Gabriel'
        ? "https://api.dicebear.com/7.x/notionists/svg?seed=Gabriel&backgroundColor=e5a00d"
        : "https://api.dicebear.com/9.x/avataaars/svg?seed=Bia&hair=longHairStraight&hairColor=a55728&skinColor=f8d25c&backgroundColor=e5a00d";

    return (
        <div className="modal-overlay">
            <div className="modal-content profile-modal" style={{ maxWidth: '400px', padding: '30px' }}>
                <button className="auth-close-btn" onClick={onClose}>
                    <X size={24} />
                </button>
                <h2 className="modal-title" style={{ textAlign: 'center', marginBottom: '20px' }}>O teu Perfil</h2>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
                    <div style={{
                        width: '120px', height: '120px', borderRadius: '50%', overflow: 'hidden',
                        border: '3px solid var(--ios-tint)', display: 'flex', justifyContent: 'center', alignItems: 'center',
                        background: 'var(--ios-surface)'
                    }}>
                        <img src={avatarUrl || defaultAvatar} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>

                    <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleFileChange}
                    />

                    <button className="ios-btn-secondary" onClick={() => fileInputRef.current?.click()} style={{ width: '100%', padding: '15px' }}>
                        <Upload size={18} /> Escolher Foto
                    </button>

                    <button className="ios-btn-primary" onClick={saveProfile} disabled={isSaving} style={{ width: '100%', padding: '15px' }}>
                        {isSaving ? "A Guardar..." : <><Check size={20} /> Guardar Perfil</>}
                    </button>
                </div>
            </div>
        </div>
    );
}
