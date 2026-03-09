import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Note = {
  id: string;
  title: string;
  content: string;
  author: string;
  created_at: string;
  updated_at: string;
};

export type DateChallenge = {
  id: string;
  title: string;
  date_time: string;
  proposed_by: string;
  status: 'pending' | 'confirmed';
  highscore_required: number;
  created_at: string;
  updated_at: string;
};
