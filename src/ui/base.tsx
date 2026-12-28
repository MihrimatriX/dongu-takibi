import { memo, type ReactNode } from 'react';
import {
  Pressable, StyleSheet, Text, View,
  type AccessibilityRole, type AccessibilityState, type StyleProp, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { faceXml } from '../core/face';
import { grow } from '../core/grow';
import { iconXml, type IconName } from '../core/icons';
import type { Mood } from '../core/types';
import type { Hex, Theme } from './palette';
import { useFontScale, useTheme } from './theme';

export const FONT = {
  400: 'Figtree_400Regular', 500: 'Figtree_500Medium', 600: 'Figtree_600SemiBold', 700: 'Figtree_700Bold',
} as const;
type Weight = keyof typeof FONT;

/** Dar yerlerdeki yazılar telefonun yazı boyutuyla büyür ama düzeni bozacak kadar değil. */
export const TIGHT = 1.25;
/** Köşeler tek yerden: basılanlar kapsül, kutular büyük yuvarlak. Alt menüyle aynı dil. */
export const ROUND = { press: 26, chip: 24, card: 24, box: 20, field: 16, sheet: 28 } as const;

type TxtProps = Omit<TextProps, 'allowFontScaling'> & { size?: number; w?: Weight; c?: Hex; mut?: boolean; line?: number; center?: boolean };
export function Txt({ size = 17, w = 400, c, mut, line, center, style, maxFontSizeMultiplier, ...rest }: TxtProps) {
  const t = useTheme();
  const k = grow(size, useFontScale(), maxFontSizeMultiplier ?? 1.5);
  const s: TextStyle = {
    fontFamily: FONT[w], fontSize: size * k, lineHeight: (line ?? Math.round(size * 1.4)) * k,
    color: c ?? (mut ? t.mut : t.ink), ...(center ? { textAlign: 'center' } : {}),
  };
  return <Text {...rest} allowFontScaling={false} style={[s, style]} />;
}
export const Head = ({ children, size = 19, ...p }: TxtProps) => (
  <Txt accessibilityRole="header" size={size} w={600} line={Math.round(size * 1.25)} {...p}>{children}</Txt>
);

export const Icon = memo(function Icon({ name, size = 22, color, stroke = 2 }: { name: IconName; size?: number; color: Hex; stroke?: number }) {
  return (
    <SvgXml
      width={size}
      height={size}
      xml={iconXml(name, color, stroke)}
      accessible={false}
      importantForAccessibility="no"
    />
  );
});

type BtnProps = {
  onPress: () => void;
  children: ReactNode;
  label?: string;
  hint?: string;
  role?: AccessibilityRole;
  state?: AccessibilityState;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  id?: string;
};
/** Dokunulan her şeyin ortak hali: en az 48 yükseklik, basınca hafif soluklaşma. */
export function Tap({ onPress, children, label, hint, role = 'button', state, disabled, style, id }: BtnProps) {
  return (
    <Pressable
      testID={id}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled, ...state }}
      style={({ pressed }) => [{ minHeight: 48, justifyContent: 'center' }, style, pressed && { opacity: 0.6 }]}
    >
      {children}
    </Pressable>
  );
}

type ButtonKind = 'main' | 'soft' | 'plain' | 'danger';
export function Button({ title, kind = 'main', style, id, ...p }: Omit<BtnProps, 'children'> & { title: string; kind?: ButtonKind }) {
  const t = useTheme();
  const bg = { main: t.acc, soft: t.fill, plain: undefined, danger: undefined }[kind];
  const ink = { main: t.on, soft: t.ink, plain: t.acc, danger: t.danger }[kind];
  return (
    <Tap id={id} {...p} style={[{ minHeight: 52, borderRadius: ROUND.press, paddingHorizontal: 20, paddingVertical: 8, backgroundColor: bg }, style]}>
      <Txt w={600} c={ink} center>{title}</Txt>
    </Tap>
  );
}
export function IconButton({ name, fill, size = 22, style, disabled, ...p }: Omit<BtnProps, 'children'> & { name: IconName; label: string; fill?: boolean; size?: number }) {
  const t = useTheme();
  return (
    <Tap {...p} disabled={disabled} style={[{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', backgroundColor: fill ? t.fill : undefined, opacity: disabled ? 0.3 : 1 }, style]}>
      <Icon name={name} size={size} color={t.mut} />
    </Tap>
  );
}

export const Card = ({ children, pad, style }: { children: ReactNode; pad?: boolean; style?: StyleProp<ViewStyle> }) => {
  const t = useTheme();
  return (
    <View style={[{ backgroundColor: t.card, borderColor: t.line, borderWidth: 1, borderRadius: ROUND.card }, pad && { padding: 18, gap: 14 }, style]}>
      {children}
    </View>
  );
};
export const line = (t: Theme, first?: boolean): ViewStyle =>
  first ? {} : { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: t.line };

/** Satırın başındaki yumuşak zeminli simge. */
export function Badge({ name, size = 38, danger }: { name: IconName; size?: number; danger?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.34, backgroundColor: danger ? t.fill : t.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={Math.round(size * 0.55)} color={danger ? t.danger : t.acc} stroke={1.9} />
    </View>
  );
}
/** Bir satırlık düğme: solda yazı, sağda ok ya da açma kapama. `icon` rozetli simge ekler. */
export function RowButton({ title, sub, first, on, muted, left, icon, danger, ...p }: Omit<BtnProps, 'children'> & { title: string; sub?: string; first?: boolean; on?: boolean; muted?: boolean; left?: IconName; icon?: IconName; danger?: boolean }) {
  const t = useTheme();
  const isSwitch = on !== undefined;
  return (
    <Tap
      {...p}
      label={p.label ?? (sub ? `${title}. ${sub}` : title)}
      role={isSwitch ? 'switch' : 'button'}
      state={isSwitch ? { checked: on } : undefined}
      style={[{ minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 12, paddingVertical: 8, paddingLeft: 16, paddingRight: 14 }, line(t, first)]}
    >
      {left && <Icon name={left} color={t.mut} />}
      {icon && <Badge name={icon} danger={danger} />}
      <View style={{ flex: 1 }}>
        <Txt mut={muted} w={icon ? 500 : 400} c={danger ? t.danger : undefined}>{title}</Txt>
        {!!sub && <Txt mut size={15}>{sub}</Txt>}
      </View>
      {isSwitch ? (
        <View style={{ width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: on ? t.acc : t.ring, alignItems: on ? 'flex-end' : 'flex-start' }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: t.bg }} />
        </View>
      ) : !left && <Icon name="sag" size={20} color={t.mut} />}
    </Tap>
  );
}

export type Option<T> = { value: T; title: string; label?: string };
/** Yan yana seçenekler; `many` ile birden çoğu seçilebilir. */
export function Segments<T extends string | number>({ options, value, onChange, many, id, size = 16 }: {
  options: Option<T>[]; value: T | T[]; onChange: (v: T) => void; many?: boolean; id?: string; size?: number;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole={many ? undefined : 'radiogroup'}>
      {options.map((o) => {
        const on = Array.isArray(value) ? value.includes(o.value) : value === o.value;
        return (
          <Tap
            key={o.value}
            id={id && `${id}-${o.value}`}
            onPress={() => onChange(o.value)}
            label={o.label ?? o.title}
            role={many ? 'checkbox' : 'radio'}
            state={{ checked: on }}
            style={{ flex: 1, minHeight: 48, borderRadius: ROUND.press, padding: 4, backgroundColor: on ? t.acc : t.fill }}
          >
            <Txt size={size} w={500} line={Math.round(size * 1.2)} center c={on ? t.on : t.ink} maxFontSizeMultiplier={TIGHT}>{o.title}</Txt>
          </Tap>
        );
      })}
    </View>
  );
}

/** Yazı biçiminde küçük düğme. */
export function LinkButton({ title, size = 16, style, ...p }: Omit<BtnProps, 'children'> & { title: string; size?: number }) {
  const t = useTheme();
  return (
    <Tap {...p} style={[{ alignSelf: 'flex-start', paddingVertical: 6 }, style]}>
      <Txt size={size} w={600} c={t.acc} style={{ textDecorationLine: 'underline' }}>{title}</Txt>
    </Tap>
  );
}

/** Sığdığı kadar yan yana dizilen seçenekler. İkinci dokunuş seçimi kaldırabilsin diye aç kapa düğmesi gibi okunur. */
/** `fit`: beş kısa seçenek dar telefonda da tek satıra yayılır; yazı büyütülünce yine alta iner. */
export function Options<T extends string | number>({ options, on, onPress, radio, id, label, fit }: {
  options: readonly (readonly [T, string])[]; on: (v: T) => boolean; onPress: (v: T) => void; radio?: boolean; id?: string; label?: string; fit?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: fit ? 6 : 8 }} accessibilityRole={radio ? 'radiogroup' : undefined} accessibilityLabel={label}>
      {options.map(([v, title]) => {
        const sel = on(v);
        return (
          <Tap
            key={v} id={id && `${id}-${v}`} label={label && !radio ? `${label}: ${title}` : title} role={radio ? 'radio' : 'checkbox'} state={{ checked: sel }} onPress={() => onPress(v)}
            style={{ borderRadius: ROUND.chip, paddingHorizontal: fit ? 9 : 16, paddingVertical: 6, flexGrow: fit ? 1 : 0, backgroundColor: sel ? t.acc : t.fill }}
          >
            <Txt size={16} w={500} c={sel ? t.on : t.ink} center={fit}>{title}</Txt>
          </Tap>
        );
      })}
    </View>
  );
}

/** Satırın sağındaki "Aldım / Alındı" düğmesi. */
export function Pill({ title, on, ...p }: Omit<BtnProps, 'children'> & { title: string; on: boolean }) {
  const t = useTheme();
  return (
    <Tap {...p} role="checkbox" state={{ checked: on }} style={{ minWidth: 104, borderRadius: ROUND.chip, borderWidth: 1.5, borderColor: t.acc, backgroundColor: on ? t.acc : undefined, paddingHorizontal: 14, alignItems: 'center' }}>
      <Txt size={16} w={600} c={on ? t.on : t.acc} maxFontSizeMultiplier={TIGHT}>{title}</Txt>
    </Tap>
  );
}

export const Face = memo(function Face({ m, size = 32 }: { m: Mood; size?: number }) {
  const t = useTheme();
  return <SvgXml width={size} height={size} xml={faceXml(m, t, size)} accessible={false} importantForAccessibility="no" />;
});

/** Dikkat edilmesi gereken bilgi. */
export function Notice({ children, title, style }: { children?: ReactNode; title?: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ borderRadius: ROUND.box, borderWidth: 1.5, borderColor: t.acc, backgroundColor: t.soft, padding: 16, gap: 6 }, style]}>
      {!!title && <Txt w={600} size={16}>{title}</Txt>}
      {typeof children === 'string' ? <Txt size={16}>{children}</Txt> : children}
    </View>
  );
}
