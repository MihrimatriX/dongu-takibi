import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { phasesOf, type PhaseSpan } from '../core/cycle';
import type { Day } from '../core/types';
import { FONT, Txt } from './base';
import { hidden } from './charts';
import { useTheme } from './theme';

const W = 328;
const H = 118;
const bell = (x: number, at: number, wide: number) => Math.exp(-(((x - at) / wide) ** 2) / 2);
/** Ders kitaplarındaki eğrilerin sade hali; `ov` yumurtlama günü, `len` döngü uzunluğu. */
const estrogen = (x: number, ov: number) => 0.14 + 0.72 * bell(x, ov - 1, 2.4) + 0.4 * bell(x, ov + 7.5, 3.4);
const progesterone = (x: number, ov: number) => 0.08 + 0.78 * bell(x, ov + 7.5, 3);

/** Hormonların ay boyunca izlediği yol ve bugünün yeri. Örnek çizimdir, ölçüm değildir. */
export function Hormones({ spans, T }: { spans?: PhaseSpan[]; T?: Day }) {
  const t = useTheme();
  const list = spans ?? phasesOf(0, 28, 5)!;
  const from = list[0]!.from;
  const len = list.at(-1)!.to - from + 1;
  const ov = list[2]!.from + 1 - from;
  const X = (d: number) => (d / len) * W;
  const Y = (v: number) => H - 22 - v * (H - 34);
  const path = (f: (x: number, ov: number) => number) => Array.from({ length: 83 }, (_, i) => (i / 82) * len).map((d, i) => `${i ? 'L' : 'M'}${X(d).toFixed(1)} ${Y(f(d, ov)).toFixed(1)}`).join('');
  const now = T !== undefined && T >= from && T < from + len ? T - from + 0.5 : null;
  return (
    <View style={{ gap: 8 }}>
      <View accessible accessibilityRole="image" accessibilityLabel="Örnek hormon eğrisi: östrojen yumurtlamadan hemen önce, progesteron yumurtlamadan bir hafta sonra en yüksek düzeyine çıkar.">
        <Svg width="100%" style={{ aspectRatio: W / H }} viewBox={`0 0 ${W} ${H}`}>
          {list.map((s, i) => <Rect key={s.id} x={X(s.from - from)} y={0} width={X(s.to - s.from + 1) - 2} height={H - 18} rx={8} fill={i % 2 ? t.fill : t.soft} />)}
          <Path d={path(progesterone)} fill="none" stroke={t.mid} strokeWidth={3} strokeLinecap="round" />
          <Path d={path(estrogen)} fill="none" stroke={t.acc} strokeWidth={3} strokeLinecap="round" />
          {now !== null && (
            <>
              <Line x1={X(now)} x2={X(now)} y1={4} y2={H - 20} stroke={t.ink} strokeWidth={1.5} strokeDasharray="3 3" />
              <Circle cx={X(now)} cy={Y(estrogen(now, ov))} r={5} fill={t.acc} stroke={t.card} strokeWidth={2} />
              <Circle cx={X(now)} cy={Y(progesterone(now, ov))} r={5} fill={t.mid} stroke={t.card} strokeWidth={2} />
            </>
          )}
          {list.map((s) => <SvgText key={s.id} x={X((s.from + s.to + 1) / 2 - from)} y={H - 4} fontSize={11} fontFamily={FONT[500]} textAnchor="middle" fill={t.mut}>{{ regl: 'Regl', folik: 'Foliküler', yum: 'Yum.', luteal: 'Luteal' }[s.id]}</SvgText>)}
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 }} {...hidden}>
        {([['Östrojen', t.acc], ['Progesteron', t.mid]] as const).map(([name, c]) => (
          <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <View style={{ width: 16, height: 4, borderRadius: 2, backgroundColor: c }} />
            <Txt size={14} mut>{name}</Txt>
          </View>
        ))}
        <Txt size={14} mut>Örnek çizim, ölçüm değil</Txt>
      </View>
    </View>
  );
}
