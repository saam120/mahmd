import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { Profile, Request, Site, supabase, Tx } from './supabase';
import { webAlert } from './webAlert';

/** Which change should ring for this person (mirrors the server's notify function). */
export function alertFor(me: Profile, r: Pick<Request, 'id' | 'site_id' | 'status'>, siteName: string) {
  const mine = me.role === 'site' && me.site_id === r.site_id;
  if (r.status === 'pending' && me.role === 'pm') return ['طلب مواد جديد', `طلب رقم ${r.id} من ${siteName} بانتظار موافقتك`];
  if (r.status === 'approved' && me.role === 'buy') return ['طلب معتمد للشراء', `طلب ${siteName} رقم ${r.id}`];
  if (r.status === 'approved' && mine) return ['تمت الموافقة على طلبك', `الطلب رقم ${r.id} الآن عند المشتريات`];
  if (r.status === 'done' && (me.role === 'pm' || mine)) return ['تم تنفيذ طلب', `نفّذت المشتريات طلب ${siteName} رقم ${r.id}`];
  if (r.status === 'rejected' && mine) return ['رُفض طلبك', `رفض مدير المشاريع الطلب رقم ${r.id}`];
  return null;
}

export function useData(me: Profile, onAlert: (text: string) => void) {
  const [sites, setSites] = useState<Site[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [people, setPeople] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const sitesRef = useRef<Site[]>([]);

  const load = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      supabase.from('sites').select('*').order('id'),
      supabase.from('requests').select('*').order('created_at', { ascending: false }).limit(500),
      me.role === 'buy' ? Promise.resolve({ data: [] as Tx[] }) :
        supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(1000),
      supabase.from('profiles').select('id, full_name, role, site_id'),
    ]);
    if (a.data) { setSites(a.data); sitesRef.current = a.data; }
    if (b.data) setRequests(b.data as Request[]);
    if (c.data) setTxs(c.data as Tx[]);
    if (d.data) setPeople(d.data as Profile[]);
    setLoading(false);
  }, [me.role]);

  useEffect(() => {
    load();
    const ch = supabase
      .channel('live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, (p) => {
        load();
        const r = p.new as Request | undefined;
        if (!r || !r.status) return;
        if (p.eventType === 'UPDATE' && (p.old as Partial<Request>)?.status === r.status) return;
        const name = sitesRef.current.find((x) => x.id === r.site_id)?.name ?? '';
        const a = alertFor(me, r, name);
        // Phones already get a push banner with sound from the server; the browser rings here.
        if (a && Platform.OS === 'web') {
          onAlert(`${a[0]}: ${a[1]}`);
          webAlert(a[0], a[1]);
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sites' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.id, me.role, me.site_id]);

  const siteName = (id: number | null) => sites.find((x) => x.id === id)?.name ?? '—';
  const personName = (id: string | null) => people.find((p) => p.id === id)?.full_name ?? '';
  return { sites, requests, txs, people, loading, reload: load, siteName, personName };
}

export type Data = ReturnType<typeof useData>;
