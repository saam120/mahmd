import { ReactNode, useEffect, useState } from 'react';
import { Modal, Pressable, StyleProp, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { C, F, s } from './theme';

type BtnKind = 'pink' | 'sky' | 'line' | 'plain';
export function Btn({ title, onPress, kind = 'plain', disabled, style }: {
  title: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const bg = kind === 'pink' ? C.pink : kind === 'sky' ? C.sky : kind === 'line' ? 'transparent' : C.card;
  const fg = kind === 'pink' || kind === 'sky' ? C.dark : C.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [{
        backgroundColor: bg, borderColor: kind === 'line' ? C.line : bg, borderWidth: 1, borderRadius: 8,
        minHeight: 46, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center',
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      }, style]}
    >
      <Text style={{ color: fg, fontFamily: F.b, fontSize: 16 }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, count, onPress }: { label: string; on: boolean; count?: number; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: 20,
        borderWidth: 1, borderColor: on ? C.sky : C.line, backgroundColor: on ? C.sky : 'transparent',
      }}
    >
      <Text style={{ color: on ? C.dark : C.ink, fontFamily: on ? F.b : F.r, fontSize: 15 }}>{label}</Text>
      {count ? (
        <View style={{ backgroundColor: C.pink, borderRadius: 10, minWidth: 20, paddingHorizontal: 5, alignItems: 'center' }}>
          <Text style={{ color: C.dark, fontFamily: F.b, fontSize: 12 }}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Field({ label, ...p }: { label: string } & TextInputProps) {
  return (
    <View style={{ flexGrow: 1 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#7f98b3" {...p} style={[s.input, p.multiline && { minHeight: 80, paddingTop: 10, textAlignVertical: 'top' }, p.style]} />
    </View>
  );
}

/** A dialog that asks for a few text values. Resolves to the values, or null on cancel. */
export type AskField = { key: string; label: string; numeric?: boolean };
export type AskState = { title: string; fields: AskField[]; ok: string; resolve: (v: Record<string, string> | null) => void } | null;

export function AskDialog({ state, close }: { state: AskState; close: () => void }) {
  const [vals, setVals] = useState<Record<string, string>>({});
  useEffect(() => setVals({}), [state]);
  if (!state) return null;
  const done = (v: Record<string, string> | null) => { state.resolve(v); close(); };
  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => done(null)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 16 }}>
        <View style={[s.card, { maxWidth: 440, width: '100%', alignSelf: 'center', padding: 20, gap: 12 }]}>
          <Text style={[s.text, { fontFamily: F.b, fontSize: 18 }]}>{state.title}</Text>
          {state.fields.map((f) => (
            <Field key={f.key} label={f.label} value={vals[f.key] ?? ''}
              keyboardType={f.numeric ? 'decimal-pad' : 'default'}
              onChangeText={(t) => setVals((v) => ({ ...v, [f.key]: t }))} />
          ))}
          <View style={s.row}>
            <Btn kind="pink" title={state.ok} onPress={() => done(vals)} />
            <Btn kind="line" title="تراجع" onPress={() => done(null)} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function Toasts({ items, dismiss }: { items: { id: number; text: string; err?: boolean }[]; dismiss: (id: number) => void }) {
  if (!items.length) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 12, left: 12, right: 12, gap: 8, alignItems: 'center', zIndex: 50 }}>
      {items.map((t) => (
        <Pressable key={t.id} onPress={() => dismiss(t.id)} accessibilityRole="alert"
          style={{ backgroundColor: t.err ? '#fff' : C.pink, borderRadius: 12, padding: 14, width: '100%', maxWidth: 520,
            flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ flex: 1, color: C.dark, fontFamily: F.b, fontSize: 15 }}>{t.text}</Text>
          <Text style={{ color: C.dark, fontSize: 20 }}>×</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Section({ children }: { children: ReactNode }) {
  return <View style={[s.card, { padding: 20 }]}>{children}</View>;
}
