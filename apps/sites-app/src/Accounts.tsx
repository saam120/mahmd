import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Profile, supabase } from './supabase';
import { C, F, fmtDate, fmtNum, s } from './theme';
import { Btn, Chip, Field, Section } from './ui';
import { Data } from './useData';

type Props = {
  me: Profile; data: Data; site: number | 'all'; setSite: (v: number | 'all') => void; wide: boolean;
  toast: (t: string, err?: boolean) => void;
};

export function Accounts({ me, data, site, setSite, wide, toast }: Props) {
  const visible = me.role === 'site' ? data.sites.filter((x) => x.id === me.site_id) : data.sites;
  const total = (id: number | 'all') => {
    let i = 0, o = 0;
    for (const t of data.txs) if (id === 'all' || t.site_id === id) { if (t.kind === 'in') i += Number(t.amount); else o += Number(t.amount); }
    return { i, o, b: i - o };
  };
  const rows = data.txs.filter((t) => site === 'all' || t.site_id === site);
  const canAdd = me.role === 'gm' || me.role === 'pm' || me.role === 'site';

  const Sum = ({ id, name, all }: { id: number | 'all'; name: string; all?: boolean }) => {
    const t = total(id);
    const on = !all && site === id;
    return (
      <Pressable onPress={() => me.role !== 'site' && setSite(id)} accessibilityRole="button"
        style={{ backgroundColor: all ? C.sky : C.card, borderRadius: 12, padding: 16, gap: 2, flexGrow: 1, flexBasis: 170,
          borderWidth: 2, borderColor: on ? C.sky : 'transparent' }}>
        <Text style={[s.mute, all && { color: C.dark }]}>{name} · الرصيد</Text>
        <Text style={{ fontFamily: F.b, fontSize: 30, color: all ? C.dark : t.b < 0 ? C.pink : C.ink }}>{fmtNum(t.b)}</Text>
        <Text style={[s.mute, { fontSize: 13 }, all && { color: C.dark }]}>وارد {fmtNum(t.i)}   صادر {fmtNum(t.o)}</Text>
      </Pressable>
    );
  };

  return (
    <View style={{ gap: 20 }}>
      <View style={[s.row, { gap: 12, alignItems: 'stretch' }]}>
        {me.role !== 'site' && <Sum id="all" name="كل المواقع" all />}
        {visible.map((x) => <Sum key={x.id} id={x.id} name={x.name} />)}
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 20, alignItems: 'flex-start' }}>
        {canAdd && <View style={{ width: wide ? 360 : '100%' }}><NewTx me={me} data={data} site={site} toast={toast} /></View>}
        <View style={{ flex: 1, width: '100%' }}>
          <Section>
            <Text style={s.h2}>كشف الحساب</Text>
            {rows.length === 0 && <Text style={[s.mute, { textAlign: 'center', paddingVertical: 24 }]}>لا توجد قيود بعد.</Text>}
            {rows.map((t) => (
              <View key={t.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line, alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.text}>{t.description || '—'}</Text>
                  <Text style={s.mute}>{data.siteName(t.site_id)} · {fmtDate(t.created_at)}</Text>
                </View>
                <Text style={{ fontFamily: F.b, fontSize: 16, color: t.kind === 'in' ? C.sky : C.pink }}>
                  {t.kind === 'in' ? '+' : '−'}{fmtNum(Number(t.amount))}
                </Text>
              </View>
            ))}
          </Section>
        </View>
      </View>
    </View>
  );
}

function NewTx({ me, data, site, toast }: { me: Profile; data: Data; site: number | 'all'; toast: (t: string, err?: boolean) => void }) {
  const [kind, setKind] = useState<'in' | 'out'>('out');
  const [amt, setAmt] = useState('');
  const [desc, setDesc] = useState('');
  const [pick, setPick] = useState<number | null>(null);
  const target = me.role === 'site' ? me.site_id : pick ?? (site === 'all' ? null : site);

  const save = async () => {
    const amount = parseFloat(amt.replace(',', '.'));
    if (!target) return toast('اختر الموقع', true);
    if (!(amount > 0)) return toast('اكتب مبلغًا صحيحًا', true);
    const { error } = await supabase.from('transactions').insert({ site_id: target, kind, amount, description: desc.trim(), created_by: me.id });
    if (error) return toast(error.message, true);
    setAmt(''); setDesc(''); toast('حُفظ القيد'); data.reload();
  };

  return (
    <Section>
      <Text style={s.h2}>قيد جديد</Text>
      <View style={{ gap: 12 }}>
        {me.role !== 'site' && (
          <View>
            <Text style={s.label}>الموقع</Text>
            <View style={s.row}>{data.sites.map((x) => <Chip key={x.id} label={x.name} on={target === x.id} onPress={() => setPick(x.id)} />)}</View>
          </View>
        )}
        <View style={s.row}>
          <Chip label="صادر (مصروف)" on={kind === 'out'} onPress={() => setKind('out')} />
          <Chip label="وارد (دفعة أو عهدة)" on={kind === 'in'} onPress={() => setKind('in')} />
        </View>
        <Field label="المبلغ" keyboardType="decimal-pad" value={amt} onChangeText={setAmt} />
        <Field label="البيان" value={desc} onChangeText={setDesc} placeholder="مثال: أجور عمالة الأسبوع" />
        <Btn kind="pink" title="حفظ القيد" onPress={save} />
      </View>
    </Section>
  );
}
