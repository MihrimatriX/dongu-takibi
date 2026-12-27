import { memo, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { dotPaint, RING, type Dot, type Ring } from '../core/ring';
import type { Theme } from './palette';
import { useTheme } from './theme';

/** Halka açılışta bir kez, nokta nokta dolar; sekmeler arasında gezerken yinelenmez. */
let shown = false;
const TIME = 700;
function useReveal(count: number) {
  const [n, setN] = useState(shown ? count : 0);
  useEffect(() => {
    if (shown) return;
    shown = true;
    let id = 0;
    let stop = false;
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => true).then((still) => {
      if (stop) return;
      if (still) return setN(Infinity);
      const start = Date.now();
      const step = () => {
        const k = (Date.now() - start) / TIME;
        if (k >= 1) return setN(Infinity);
        setN(Math.ceil((1 - (1 - k) ** 2) * count));
        id = requestAnimationFrame(step);
      };
      step();
    });
    /* Animasyon yarıda kalırsa halka eksik kalmasın. */
    const safe = setTimeout(() => setN(Infinity), TIME * 2);
    return () => { stop = true; cancelAnimationFrame(id); clearTimeout(safe); setN(Infinity); };
  }, [count]);
  return n;
}
const DotView = memo(function DotView({ d, t }: { d: Dot; t: Theme }) {
  return (
    <>
      {d.today && <Circle cx={d.x} cy={d.y} r={d.r + 4.6} fill={t.card} stroke={t.ink} strokeWidth={2.5} />}
      <Circle cx={d.x} cy={d.y} r={d.r} {...dotPaint(d, t)} />
    </>
  );
});

/** Döngünün ya da hamilelik haftalarının noktalı halkası, ortasında yazı. */
export function RingView({ ring, label, children }: { ring: Ring; label: string; children: ReactNode }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const size = Math.min(RING, width * 0.84);
  const n = useReveal(ring.dots.length);
  return (
    <View style={{ width: size, height: size, alignSelf: 'center' }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={size} height={size} viewBox={`0 0 ${RING} ${RING}`} style={{ position: 'absolute' }}>
        {ring.dots.slice(0, n).map((d, i) => <DotView key={i} d={d} t={t} />)}
        {!!ring.arc && <Path d={ring.arc} fill="none" stroke={t.acc} strokeWidth={3} strokeLinecap="round" />}
      </Svg>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: size * 0.18 }}>{children}</View>
    </View>
  );
}
