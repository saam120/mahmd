import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const configured = Boolean(url && key);

export const supabase = createClient(url || 'https://placeholder.supabase.co', key || 'placeholder', {
  auth: {
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
  },
});

// Keep the session fresh only while the app is in the foreground (native).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => {
    if (s === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export type Role = 'gm' | 'pm' | 'buy' | 'site';
export type Profile = { id: string; full_name: string; role: Role | null; site_id: number | null };
export type Site = {
  id: number; name: string;
  project_manager: string; engineer: string; labor_supervisor: string; storekeeper: string;
};
export type TeamKey = 'project_manager' | 'engineer' | 'labor_supervisor' | 'storekeeper';
export const TEAM: [TeamKey, string][] = [
  ['project_manager', 'مدير المشروع'],
  ['engineer', 'مهندس المشروع'],
  ['labor_supervisor', 'مسئول العمال'],
  ['storekeeper', 'أمين المستودع'],
];
export type Item = { n: string; q: string; u: string };
export type Status = 'pending' | 'approved' | 'rejected' | 'done';
export type Request = {
  id: number; site_id: number; created_by: string; created_at: string;
  items: Item[]; need_date: string | null; note: string; status: Status;
  approved_at: string | null; rejected_at: string | null; reason: string | null;
  done_at: string | null; cost: number | null; vendor: string | null;
};
export type Tx = {
  id: number; site_id: number; kind: 'in' | 'out'; amount: number;
  description: string; created_at: string; request_id: number | null;
};
