import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { supabase } from './supabase';
import { C, F, s } from './theme';
import { Btn, Field } from './ui';

const ERR: Record<string, string> = {
  'Invalid login credentials': 'البريد أو كلمة المرور غير صحيحة',
  'User already registered': 'هذا البريد مسجّل من قبل، سجّل الدخول',
  'Email not confirmed': 'أكّد بريدك من الرسالة التي وصلتك أولًا',
};

export function Login() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setMsg('');
    if (!email.trim() || pass.length < 6) return setMsg('اكتب البريد وكلمة مرور من 6 أحرف على الأقل');
    if (mode === 'up' && !name.trim()) return setMsg('اكتب اسمك');
    setBusy(true);
    const { error, data } = mode === 'in'
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password: pass })
      : await supabase.auth.signUp({ email: email.trim(), password: pass, options: { data: { full_name: name.trim() } } });
    setBusy(false);
    if (error) return setMsg(ERR[error.message] ?? error.message);
    if (mode === 'up' && !data.session) setMsg('أرسلنا رسالة تأكيد إلى بريدك. أكّدها ثم سجّل الدخول.');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        <View style={{ maxWidth: 420, width: '100%', alignSelf: 'center', gap: 14 }}>
          <Text style={{ color: C.ink, fontFamily: F.b, fontSize: 36, lineHeight: 44 }}>نظام المواقع</Text>
          <Text style={s.mute}>طلبات المواد وحسابات المواقع الخمسة في مكان واحد.</Text>
          {mode === 'up' && <Field label="الاسم" value={name} onChangeText={setName} autoComplete="name" />}
          <Field label="البريد الإلكتروني" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <Field label="كلمة المرور" value={pass} onChangeText={setPass} secureTextEntry autoComplete={mode === 'in' ? 'current-password' : 'new-password'} onSubmitEditing={go} />
          {msg ? <Text style={[s.text, { color: C.pink }]}>{msg}</Text> : null}
          <Btn kind="pink" title={busy ? 'لحظة…' : mode === 'in' ? 'تسجيل الدخول' : 'إنشاء حساب'} disabled={busy} onPress={go} />
          <Btn kind="line" title={mode === 'in' ? 'موظف جديد؟ أنشئ حسابًا' : 'لديك حساب؟ سجّل الدخول'} onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
