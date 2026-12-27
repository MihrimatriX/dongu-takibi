import type { ComponentProps, ComponentRef, ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import { FONT, Txt } from './base';
import { useTheme } from './theme';

export const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ gap: 8 }}>
    <Txt size={16} w={600}>{title}</Txt>
    {children}
  </View>
);
export type InputRef = ComponentRef<typeof TextInput>;
/** Parmakla kolay dokunulan yazı alanı. */
export function Input({ style, ...p }: ComponentProps<typeof TextInput>) {
  const t = useTheme();
  return (
    <TextInput
      placeholderTextColor={t.mut}
      selectionColor={t.acc}
      cursorColor={t.acc}
      maxFontSizeMultiplier={1.4}
      autoCorrect={false}
      keyboardAppearance={t.dark ? 'dark' : 'light'}
      {...p}
      style={[{
        minHeight: 52, borderRadius: 16, borderWidth: 1.5, borderColor: t.field, backgroundColor: t.card,
        paddingHorizontal: 14, paddingVertical: 10, color: t.ink, fontSize: 17, fontFamily: FONT[400],
      }, style]}
    />
  );
}
/** Yazılan metindeki rakamları sayıya çevirir. */
export const digits = (s: string) => Number(s.replace(/\D/g, '')) || 0;
