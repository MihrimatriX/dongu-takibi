import type { ReactElement, ReactNode } from 'react';
import { PixelRatio } from 'react-native';
import { FlexWidget, ListWidget, TextWidget, type FlexWidgetStyle } from 'react-native-android-widget';
import type { Theme } from '../ui/palette';

export const REGULAR = 'Figtree_400Regular';
export const STRONG = 'Figtree_600SemiBold';
/** Widget'ın telefondaki ölçüsü (dp). */
export type Size = { width: number; height: number };
type Place = 'bugun' | 'takvim' | 'duygu' | 'ilac';

/** Dokununca uygulamanın o yerini açar. */
export const opens = (to: Place) => ({ clickAction: 'OPEN_URI', clickActionData: { uri: `dongutakibi://${to}` } });

export const Box = ({ t, label, to, children, style }: { t: Theme; label: string; to: Place; children: ReactNode; style?: FlexWidgetStyle }) => (
  <FlexWidget {...opens(to)} accessibilityLabel={label} style={{ width: 'match_parent', height: 'match_parent', flexDirection: 'column', backgroundColor: t.card, borderRadius: 22, ...style }}>
    {children}
  </FlexWidget>
);
/**
 * Satırlar sığıyorsa düz çizilir, yalnız sığmayınca kaydırılan liste olur. Listeyi ana ekran
 * uygulaması ayrı bir servisten okur ve kimi zaman boş gösterir; düz çizimde böyle bir ara adım yok.
 */
export function Rows({ children, row, head, height }: { children: ReactElement[]; row: number; head: number; height: number }) {
  const room = height - head * Math.max(1, PixelRatio.getFontScale());
  const Holder = children.length * row <= room ? FlexWidget : ListWidget;
  return <Holder style={{ width: 'match_parent', height: 'match_parent' }}>{children}</Holder>;
}
export const Message = ({ t, text, to = 'bugun' }: { t: Theme; text: string; to?: Place }) => (
  <Box t={t} label={text} to={to} style={{ justifyContent: 'center', alignItems: 'center', padding: 14 }}>
    <TextWidget text={text} maxLines={4} truncate="END" style={{ fontSize: 14, fontFamily: REGULAR, color: t.mut, textAlign: 'center' }} />
  </Box>
);
export const Title = ({ t, text }: { t: Theme; text: string }) => (
  <TextWidget text={text} maxLines={1} truncate="END" style={{ fontSize: 15, fontFamily: STRONG, color: t.ink }} />
);
/**
 * Android tarafı ölçüsü yazılmamış SVG'yi 512'lik bir kareye çizip küçültüyor, o yüzden ölçü
 * her zaman yazılır; dört kat büyük olması kenarları keskin tutar.
 */
export const SHARP = 4;
