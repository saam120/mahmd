import { StyleSheet } from 'react-native';

export const C = {
  bg: '#0a2540',
  top: '#071a2e',
  card: '#11335a',
  field: '#0d2b4b',
  line: 'rgba(255,255,255,0.15)',
  ink: '#ffffff',
  mute: '#b6cbe0',
  sky: '#8fd3ff',
  pink: '#ff5c8a',
  dark: '#0a2540',
};

export const F = {
  r: 'IBMPlexSansArabic_400Regular',
  m: 'IBMPlexSansArabic_500Medium',
  b: 'IBMPlexSansArabic_700Bold',
};

export const ROLES: Record<string, string> = {
  gm: 'المدير العام',
  pm: 'مدير المشاريع',
  buy: 'مسئول المشتريات',
  site: 'مسئول موقع',
};

export const STATUS: Record<string, string> = {
  pending: 'بانتظار موافقة مدير المشاريع',
  approved: 'معتمد، عند المشتريات',
  done: 'تم التنفيذ',
  rejected: 'مرفوض',
};

const dateFmt = new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', { dateStyle: 'medium', timeStyle: 'short' });
const numFmt = new Intl.NumberFormat('ar-u-nu-latn', { maximumFractionDigits: 2 });
export const fmtDate = (s?: string | null) => (s ? dateFmt.format(new Date(s)) : '');
export const fmtNum = (n: number) => numFmt.format(n);

export const s = StyleSheet.create({
  text: { color: C.ink, fontFamily: F.r, fontSize: 16, writingDirection: 'rtl' },
  mute: { color: C.mute, fontFamily: F.r, fontSize: 14, writingDirection: 'rtl' },
  h2: { color: C.ink, fontFamily: F.b, fontSize: 20, marginBottom: 12, writingDirection: 'rtl' },
  card: { backgroundColor: C.card, borderRadius: 12, padding: 16, gap: 10 },
  input: {
    backgroundColor: C.field, borderColor: C.line, borderWidth: 1, borderRadius: 8,
    paddingHorizontal: 12, minHeight: 46, color: C.ink, fontFamily: F.r, fontSize: 16,
    writingDirection: 'rtl',
  },
  label: { color: C.mute, fontFamily: F.r, fontSize: 14, marginBottom: 4, writingDirection: 'rtl' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
});
