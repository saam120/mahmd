import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Item, Profile, Request, supabase } from './supabase';
import { C, F, fmtDate, fmtNum, s, STATUS } from './theme';
import { AskField, Btn, Chip, Field, Section } from './ui';
import { Data } from './useData';

type Props = {
  me: Profile; data: Data; site: number | 'all'; wide: boolean;
  ask: (title: string, fields: AskField[], ok: string) => Promise<Record<string, string> | null>;
  toast: (t: string, err?: boolean) => void;
};

const STAT_FILTERS: [string, string][] = [
  ['all', 'الكل'], ['pending', 'بانتظار الموافقة'], ['approved', 'عند المشتريات'], ['done', 'منفّذة'], ['rejected', 'مرفوضة'],
];

export function Requests({ me, data, site, wide, ask, toast }: Props) {
  const [stat, setStat] = useState('all');
  const inSite = (r: Request) => site === 'all' || r.site_id === site;
  const list = data.requests.filter((r) => inSite(r) && (stat === 'all' || r.status === stat));

  const run = async (p: PromiseLike<{ error: { message: string } | null }>, ok?: string) => {
    const { error } = await p;
    if (error) toast(error.message, true);
    else { if (ok) toast(ok); data.reload(); }
  };

  const act = async (r: Request, a: 'ok' | 'no' | 'done' | 'del') => {
    if (a === 'ok') return run(supabase.rpc('approve_request', { req: r.id }), 'تمت الموافقة وأُبلغت المشتريات والموقع');
    if (a === 'no') {
      const v = await ask(`رفض طلب ${data.siteName(r.site_id)}`, [{ key: 'why', label: 'سبب الرفض' }], 'رفض الطلب');
      if (v) return run(supabase.rpc('reject_request', { req: r.id, why: v.why ?? '' }), 'رُفض الطلب');
    }
    if (a === 'done') {
      const v = await ask(`تنفيذ طلب ${data.siteName(r.site_id)}`, [
        { key: 'cost', label: 'التكلفة (تُقيَّد مصروفًا على حساب الموقع)', numeric: true },
        { key: 'vendor', label: 'المورد' },
      ], 'تأكيد التنفيذ');
      if (v) return run(supabase.rpc('complete_request', {
        req: r.id, price: parseFloat((v.cost ?? '').replace(',', '.')) || 0, supplier: v.vendor ?? '',
      }), 'تم التنفيذ وأُبلغ مدير المشاريع والموقع');
    }
    if (a === 'del') {
      const v = await ask('إلغاء هذا الطلب نهائيًا؟', [], 'إلغاء الطلب');
      if (v) return run(supabase.from('requests').delete().eq('id', r.id), 'أُلغي الطلب');
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={s.row}>
        {STAT_FILTERS.map(([k, l]) => (
          <Chip key={k} label={l} on={stat === k} onPress={() => setStat(k)}
            count={data.requests.filter((r) => inSite(r) && (k === 'all' || r.status === k)).length} />
        ))}
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 20, alignItems: 'flex-start' }}>
        {me.role === 'site' && <View style={{ width: wide ? 360 : '100%' }}><NewRequest me={me} onDone={() => { setStat('all'); data.reload(); }} toast={toast} /></View>}
        <View style={{ flex: 1, width: '100%', gap: 12 }}>
          {list.length === 0 && (
            <Text style={[s.mute, { textAlign: 'center', paddingVertical: 32 }]}>{data.loading ? 'جارٍ التحميل…' : 'لا توجد طلبات هنا.'}</Text>
          )}
          {list.map((r) => <Card key={r.id} r={r} me={me} data={data} act={act} />)}
        </View>
      </View>
    </View>
  );
}

function Card({ r, me, data, act }: { r: Request; me: Profile; data: Data; act: (r: Request, a: 'ok' | 'no' | 'done' | 'del') => void }) {
  const st = r.status;
  const edge = st === 'approved' ? C.pink : st === 'done' ? '#fff' : st === 'rejected' ? C.line : C.sky;
  const by = data.personName(r.created_by);
  const own = me.role === 'site' && me.site_id === r.site_id;
  const steps: [string, string | null, boolean, boolean][] = [
    ['رفع الطلب', r.created_at, true, false],
    [st === 'rejected' ? 'رفض مدير المشاريع' : 'موافقة مدير المشاريع', r.approved_at ?? r.rejected_at, st !== 'pending', st === 'rejected'],
    ['تنفيذ المشتريات', r.done_at, st === 'done', false],
  ];
  return (
    <View style={[s.card, { borderStartWidth: 4, borderStartColor: edge, opacity: st === 'rejected' ? 0.85 : 1 }]}>
      <View style={[s.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
        <View style={{ flexShrink: 1 }}>
          <Text style={[s.text, { fontFamily: F.b, fontSize: 17 }]}>{data.siteName(r.site_id)}</Text>
          <Text style={s.mute}>طلب رقم {r.id} · {fmtDate(r.created_at)}{by ? ` · ${by}` : ''}</Text>
        </View>
        <View style={{
          borderRadius: 14, paddingHorizontal: 12, paddingVertical: 2, borderWidth: 1,
          borderColor: st === 'pending' ? C.sky : st === 'rejected' ? C.pink : edge,
          backgroundColor: st === 'approved' ? C.pink : st === 'done' ? '#fff' : 'transparent',
        }}>
          <Text style={{ fontFamily: F.b, fontSize: 13, color: st === 'pending' ? C.sky : st === 'rejected' ? C.pink : C.dark }}>{STATUS[st]}</Text>
        </View>
      </View>
      <View>
        {r.items.map((i, k) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4, borderBottomWidth: 1, borderStyle: 'dashed', borderBottomColor: C.line }}>
            <Text style={[s.text, { fontFamily: F.b, flexShrink: 1 }]}>{i.n}</Text>
            <Text style={s.mute}>{i.q} {i.u}</Text>
          </View>
        ))}
      </View>
      {r.need_date ? <Text style={s.mute}>مطلوب قبل: {r.need_date}</Text> : null}
      {r.note ? <Text style={s.text}>{r.note}</Text> : null}
      {st === 'rejected' ? <Text style={[s.text, { color: C.pink }]}>سبب الرفض: {r.reason || 'لم يُذكر'}</Text> : null}
      {st === 'done' && (r.cost || r.vendor) ? (
        <Text style={s.text}>{r.cost ? `التكلفة: ${fmtNum(Number(r.cost))}` : ''}{r.vendor ? ` · المورد: ${r.vendor}` : ''}</Text>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {steps.map(([l, at, on, bad], k) => (
          <View key={k} style={{ flex: 1, gap: 2 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: bad ? C.pink : on ? C.sky : C.line }} />
            <Text style={[s.mute, { fontSize: 13, color: on ? C.ink : C.mute }]}>{l}</Text>
            <Text style={[s.mute, { fontSize: 12 }]}>{fmtDate(at)}</Text>
          </View>
        ))}
      </View>
      <View style={s.row}>
        {me.role === 'pm' && st === 'pending' && <>
          <Btn kind="sky" title="موافقة" onPress={() => act(r, 'ok')} />
          <Btn kind="line" title="رفض" onPress={() => act(r, 'no')} />
        </>}
        {me.role === 'buy' && st === 'approved' && <Btn kind="pink" title="تم التنفيذ" onPress={() => act(r, 'done')} />}
        {own && st === 'pending' && <Btn kind="line" title="إلغاء الطلب" onPress={() => act(r, 'del')} />}
      </View>
    </View>
  );
}

function NewRequest({ me, onDone, toast }: { me: Profile; onDone: () => void; toast: (t: string, err?: boolean) => void }) {
  const blank = (): Item => ({ n: '', q: '', u: '' });
  const [items, setItems] = useState<Item[]>([blank()]);
  const [need, setNeed] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const setItem = (k: number, p: Partial<Item>) => setItems((a) => a.map((x, i) => (i === k ? { ...x, ...p } : x)));

  const submit = async () => {
    const clean = items.map((i) => ({ n: i.n.trim(), q: i.q.trim(), u: i.u.trim() })).filter((i) => i.n);
    if (!clean.length) return toast('أضف مادة واحدة على الأقل', true);
    if (need && !/^\d{4}-\d{2}-\d{2}$/.test(need)) return toast('اكتب التاريخ بهذا الشكل: 2026-12-31', true);
    setBusy(true);
    const { error } = await supabase.from('requests').insert({
      site_id: me.site_id, created_by: me.id, items: clean, need_date: need || null, note: note.trim(),
    });
    setBusy(false);
    if (error) return toast(error.message, true);
    setItems([blank()]); setNeed(''); setNote('');
    toast('رُفع الطلب إلى مدير المشاريع');
    onDone();
  };

  return (
    <Section>
      <Text style={s.h2}>طلب مواد جديد</Text>
      <View style={{ gap: 8 }}>
        {items.map((i, k) => (
          <View key={k} style={{ flexDirection: 'row', gap: 6 }}>
            <View style={{ flex: 3 }}><Field label={k ? '' : 'المادة'} value={i.n} onChangeText={(t) => setItem(k, { n: t })} /></View>
            <View style={{ flex: 1.3 }}><Field label={k ? '' : 'الكمية'} value={i.q} keyboardType="decimal-pad" onChangeText={(t) => setItem(k, { q: t })} /></View>
            <View style={{ flex: 1.5 }}><Field label={k ? '' : 'الوحدة'} value={i.u} onChangeText={(t) => setItem(k, { u: t })} /></View>
            {items.length > 1 && (
              <Pressable accessibilityLabel="حذف المادة" onPress={() => setItems((a) => a.filter((_, j) => j !== k))}
                style={{ width: 40, minHeight: 46, alignSelf: 'flex-end', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 8 }}>
                <Text style={{ color: C.mute, fontSize: 18 }}>×</Text>
              </Pressable>
            )}
          </View>
        ))}
        <Btn kind="line" title="إضافة مادة" onPress={() => setItems((a) => [...a, blank()])} />
        <Field label="تاريخ الحاجة (اختياري)" placeholder="2026-12-31" value={need} onChangeText={setNeed} />
        <Field label="ملاحظات" multiline value={note} onChangeText={setNote} placeholder="مثال: للدور الثاني، التسليم صباحًا" />
        <Btn kind="pink" title={busy ? 'جارٍ الرفع…' : 'رفع الطلب إلى مدير المشاريع'} disabled={busy} onPress={submit} />
      </View>
    </Section>
  );
}
