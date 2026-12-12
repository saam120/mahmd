import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Profile, Role, Site, supabase, TEAM } from './supabase';
import { C, F, ROLES, s } from './theme';
import { Btn, Chip, Field, Section } from './ui';
import { Data } from './useData';

export function Settings({ me, data, toast }: { me: Profile; data: Data; toast: (t: string, err?: boolean) => void }) {
  const waiting = data.people.filter((p) => !p.role);
  const staff = data.people.filter((p) => p.role);

  return (
    <View style={{ gap: 20 }}>
      <Section>
        <Text style={s.h2}>المواقع وفرق العمل</Text>
        <Text style={[s.mute, { marginBottom: 8 }]}>اسم كل موقع وأسماء فريقه. تظهر الأسماء لكل من يفتح الموقع.</Text>
        <View style={[s.row, { alignItems: 'stretch', gap: 12 }]}>
          {data.sites.map((x) => <SiteCard key={x.id} site={x} data={data} toast={toast} />)}
        </View>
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

function SiteCard({ site, data, toast }: { site: Site; data: Data; toast: (t: string, err?: boolean) => void }) {
  const pick = (x: Site) => ({ name: x.name, ...Object.fromEntries(TEAM.map(([k]) => [k, x[k] ?? ''])) }) as Record<string, string>;
  const [v, setV] = useState<Record<string, string>>(pick(site));
  const [busy, setBusy] = useState(false);
  const orig = pick(site);
  const origKey = JSON.stringify(orig);
  // Reset only when this site's saved values change, so live updates don't wipe what's being typed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setV(pick(site)), [origKey]);
  const changed = Object.keys(v).some((k) => v[k].trim() !== (orig[k] ?? ''));

  const save = async () => {
    if (!v.name.trim()) return toast('اسم الموقع مطلوب', true);
    setBusy(true);
    const patch = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()]));
    const { error } = await supabase.from('sites').update(patch).eq('id', site.id);
    setBusy(false);
    if (error) return toast(error.message, true);
    toast(`حُفظت بيانات ${patch.name}`); data.reload();
  };

  return (
    <View style={{ flexBasis: 210, flexGrow: 1, backgroundColor: C.field, borderRadius: 12, padding: 16, gap: 10 }}>
      <Field label={`اسم الموقع ${site.id}`} value={v.name} onChangeText={(t) => setV((o) => ({ ...o, name: t }))} />
      {TEAM.map(([k, l]) => (
        <Field key={k} label={l} value={v[k]} onChangeText={(t) => setV((o) => ({ ...o, [k]: t }))} />
      ))}
      <Btn kind={changed ? 'pink' : 'line'} title={busy ? 'جارٍ الحفظ…' : 'حفظ'} disabled={!changed || busy} onPress={save} />
    </View>
  );
}
