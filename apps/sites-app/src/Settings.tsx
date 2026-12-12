import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Profile, Role, supabase } from './supabase';
import { C, F, ROLES, s } from './theme';
import { Btn, Chip, Field, Section } from './ui';
import { Data } from './useData';

export function Settings({ me, data, toast }: { me: Profile; data: Data; toast: (t: string, err?: boolean) => void }) {
  const [names, setNames] = useState<Record<number, string>>({});
  useEffect(() => setNames(Object.fromEntries(data.sites.map((x) => [x.id, x.name]))), [data.sites]);

  const saveSites = async () => {
    for (const x of data.sites) {
      const n = (names[x.id] ?? '').trim();
      if (n && n !== x.name) {
        const { error } = await supabase.from('sites').update({ name: n }).eq('id', x.id);
        if (error) return toast(error.message, true);
      }
    }
    toast('حُفظت أسماء المواقع'); data.reload();
  };

  const waiting = data.people.filter((p) => !p.role);
  const staff = data.people.filter((p) => p.role);

  return (
    <View style={{ gap: 20 }}>
      <Section>
        <Text style={s.h2}>أسماء المواقع</Text>
        <View style={[s.row, { alignItems: 'flex-end' }]}>
          {data.sites.map((x) => (
            <View key={x.id} style={{ flexBasis: 180, flexGrow: 1 }}>
              <Field label={`الموقع ${x.id}`} value={names[x.id] ?? ''} onChangeText={(t) => setNames((v) => ({ ...v, [x.id]: t }))} />
            </View>
          ))}
        </View>
        <View style={{ marginTop: 12, alignItems: 'flex-start' }}><Btn kind="pink" title="حفظ الأسماء" onPress={saveSites} /></View>
      </Section>

      <Section>
        <Text style={s.h2}>بانتظار تحديد الدور</Text>
        <Text style={[s.mute, { marginBottom: 8 }]}>كل من ينشئ حسابًا في التطبيق يظهر هنا حتى تحدد دوره والموقع الذي يتبع له.</Text>
        {waiting.length === 0 && <Text style={s.mute}>لا أحد بالانتظار.</Text>}
        {waiting.map((p) => <Person key={p.id} p={p} data={data} toast={toast} self={p.id === me.id} />)}
      </Section>

      <Section>
        <Text style={s.h2}>الموظفون</Text>
        {staff.map((p) => <Person key={p.id} p={p} data={data} toast={toast} self={p.id === me.id} />)}
      </Section>
    </View>
  );
}

function Person({ p, data, toast, self }: { p: Profile; data: Data; toast: (t: string, err?: boolean) => void; self: boolean }) {
  const [role, setRole] = useState<Role | null>(p.role);
  const [site, setSite] = useState<number | null>(p.site_id);
  const changed = role !== p.role || (role === 'site' && site !== p.site_id);

  const save = async (r: Role | null) => {
    if (r === 'site' && !site) return toast('اختر موقع هذا الموظف', true);
    const { error } = await supabase.from('profiles').update({ role: r, site_id: r === 'site' ? site : null }).eq('id', p.id);
    if (error) return toast(error.message, true);
    toast(r ? `حُفظ دور ${p.full_name || 'الموظف'}` : 'أُزيل الدور'); data.reload();
  };

  return (
    <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line, gap: 8 }}>
      <Text style={[s.text, { fontFamily: F.b }]}>{p.full_name || 'بلا اسم'}{self ? ' (أنت)' : ''}</Text>
      <View style={s.row}>
        {(Object.keys(ROLES) as Role[]).map((k) => <Chip key={k} label={ROLES[k]} on={role === k} onPress={() => setRole(k)} />)}
      </View>
      {role === 'site' && (
        <View style={s.row}>{data.sites.map((x) => <Chip key={x.id} label={x.name} on={site === x.id} onPress={() => setSite(x.id)} />)}</View>
      )}
      <View style={s.row}>
        {changed && <Btn kind="sky" title="حفظ" onPress={() => save(role)} />}
        {p.role && !self && <Btn kind="line" title="إيقاف الحساب" onPress={() => { setRole(null); save(null); }} />}
      </View>
    </View>
  );
}
