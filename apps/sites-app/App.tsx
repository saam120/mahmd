import {
  IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_700Bold, useFonts,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import type { Session } from '@supabase/supabase-js';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Accounts } from './src/Accounts';
import { Login } from './src/Login';
import { registerPush, unregisterPush } from './src/push';
import { Requests } from './src/Requests';
import { Settings } from './src/Settings';
import { configured, Profile, Site, supabase, TEAM } from './src/supabase';
import { C, F, ROLES, s } from './src/theme';
import { AskDialog, AskField, AskState, Btn, Chip, Toasts } from './src/ui';
import { useData } from './src/useData';
import { enableWebAlerts, webAlertsOn } from './src/webAlert';

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
}

export default function App() {
  const [fonts] = useFonts({ IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_700Bold });
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, sess) => setSession(sess));
    return () => data.subscription.unsubscribe();
  }, []);

  let body;
  if (!fonts || session === undefined) body = <Center><ActivityIndicator color={C.sky} /></Center>;
  else if (!configured) body = <Center><Text style={[s.text, { textAlign: 'center' }]}>التطبيق غير مربوط بقاعدة البيانات بعد. راجع ملف SETUP.md.</Text></Center>;
  else if (!session) body = <Login />;
  else body = <Signed session={session} />;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: C.bg }}>{body}</View>
    </SafeAreaProvider>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>{children}</View>;
}

function Signed({ session }: { session: Session }) {
  const [me, setMe] = useState<Profile | null>(null);
  const pushToken = useRef<string | null>(null);

  const loadMe = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('id, full_name, role, site_id').eq('id', session.user.id).single();
    setMe((data as Profile) ?? { id: session.user.id, full_name: '', role: null, site_id: null });
  }, [session.user.id]);

  useEffect(() => {
    loadMe();
    const ch = supabase.channel('me')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${session.user.id}` }, () => loadMe())
      .subscribe();
    registerPush(session.user.id).then((t) => { pushToken.current = t; }).catch(() => {});
    return () => { supabase.removeChannel(ch); };
  }, [session.user.id, loadMe]);

  const signOut = async () => { await unregisterPush(pushToken.current).catch(() => {}); await supabase.auth.signOut(); };

  if (!me) return <Center><ActivityIndicator color={C.sky} /></Center>;
  if (!me.role) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <Center>
          <Text style={[s.h2, { textAlign: 'center' }]}>لم يُحدَّد دورك بعد</Text>
          <Text style={[s.mute, { textAlign: 'center', maxWidth: 420, marginBottom: 20 }]}>
            اطلب من المدير العام أن يحدد دورك والموقع الذي تتبع له من صفحة الإعدادات. ستظهر لك الصفحات تلقائيًا بعدها.
          </Text>
          <View style={s.row}><Btn kind="sky" title="تحديث" onPress={loadMe} /><Btn kind="line" title="تسجيل الخروج" onPress={signOut} /></View>
        </Center>
      </SafeAreaView>
    );
  }
  return <Main me={me} signOut={signOut} />;
}

type Tab = 'req' | 'acc' | 'set';

function Main({ me, signOut }: { me: Profile; signOut: () => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [tab, setTab] = useState<Tab>('req');
  const [site, setSite] = useState<number | 'all'>(me.role === 'site' && me.site_id ? me.site_id : 'all');
  const [toasts, setToasts] = useState<{ id: number; text: string; err?: boolean }[]>([]);
  const [askState, setAskState] = useState<AskState>(null);
  const [soundOn, setSoundOn] = useState(webAlertsOn());

  const toast = useCallback((text: string, err?: boolean) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [{ id, text, err }, ...t].slice(0, 4));
    if (err) setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 7000);
  }, []);
  const ask = (title: string, fields: AskField[], ok: string) =>
    new Promise<Record<string, string> | null>((resolve) => setAskState({ title, fields, ok, resolve }));

  const data = useData(me, (t) => toast(t));
  useEffect(() => { if (me.role === 'site' && me.site_id) setSite(me.site_id); }, [me.role, me.site_id]);

  const tabs: [Tab, string][] = [['req', 'طلبات المواد'], ...(me.role !== 'buy' ? [['acc', 'الحسابات'] as [Tab, string]] : []),
    ...(me.role === 'gm' ? [['set', 'الإعدادات'] as [Tab, string]] : [])];
  const open = (id: number | 'all') => data.requests.filter((r) => (id === 'all' || r.site_id === id) && (r.status === 'pending' || r.status === 'approved')).length;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
      <View style={{ backgroundColor: C.top, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <View style={{ maxWidth: 1240, width: '100%', alignSelf: 'center', paddingHorizontal: 16 }}>
          <View style={[s.row, { paddingVertical: 12, gap: 12 }]}>
            <Text style={{ color: C.ink, fontFamily: F.b, fontSize: wide ? 28 : 22, flexGrow: 1 }}>نظام المواقع</Text>
            <Text style={s.mute}>
              <Text style={{ color: C.ink, fontFamily: F.m }}>{me.full_name || ROLES[me.role!]}</Text>
              {' · '}{ROLES[me.role!]}{me.role === 'site' ? ` · ${data.siteName(me.site_id)}` : ''}
            </Text>
            {Platform.OS === 'web' && !soundOn && (
              <Btn kind="pink" title="تفعيل التنبيه الصوتي" onPress={async () => setSoundOn(await enableWebAlerts())} />
            )}
            <Btn kind="line" title="خروج" onPress={signOut} />
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {tabs.map(([k, l]) => (
              <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}
                style={{ paddingHorizontal: 12, minHeight: 46, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: tab === k ? C.sky : 'transparent' }}>
                <Text style={{ fontFamily: F.b, fontSize: 16, color: tab === k ? C.ink : C.mute }}>{l}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ maxWidth: 1240, width: '100%', alignSelf: 'center', padding: 16, paddingBottom: 64, gap: 16 }}>
        {tab !== 'set' && me.role !== 'site' && (
          <View style={s.row}>
            <Chip label="كل المواقع" on={site === 'all'} count={tab === 'req' ? open('all') : 0} onPress={() => setSite('all')} />
            {data.sites.map((x) => <Chip key={x.id} label={x.name} on={site === x.id} count={tab === 'req' ? open(x.id) : 0} onPress={() => setSite(x.id)} />)}
          </View>
        )}
        {tab !== 'set' && site !== 'all' && <SiteTeam site={data.sites.find((x) => x.id === site)} />}
        {tab === 'req' && <Requests me={me} data={data} site={site} wide={wide} ask={ask} toast={toast} />}
        {tab === 'acc' && <Accounts me={me} data={data} site={site} setSite={setSite} wide={wide} toast={toast} />}
        {tab === 'set' && <Settings me={me} data={data} toast={toast} />}
      </ScrollView>
      <Toasts items={toasts} dismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      <AskDialog state={askState} close={() => setAskState(null)} />
    </SafeAreaView>
  );
}

/** The selected site's team, shown above its requests and accounts. */
function SiteTeam({ site }: { site?: Site }) {
  if (!site) return null;
  const filled = TEAM.filter(([k]) => site[k]);
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 12, padding: 16, gap: 10 }}>
      <Text style={{ color: C.ink, fontFamily: F.b, fontSize: 18 }}>فريق {site.name}</Text>
      {filled.length === 0 ? (
        <Text style={s.mute}>لم تُضف أسماء الفريق بعد. يضيفها المدير العام من الإعدادات.</Text>
      ) : (
        <View style={[s.row, { gap: 12 }]}>
          {TEAM.map(([k, l]) => (
            <View key={k} style={{ flexBasis: 200, flexGrow: 1, borderStartWidth: 3, borderStartColor: C.sky, paddingHorizontal: 12, paddingVertical: 2 }}>
              <Text style={s.mute}>{l}</Text>
              <Text style={[s.text, { fontFamily: F.m, color: site[k] ? C.ink : C.mute }]}>{site[k] || 'لم يُحدَّد'}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
