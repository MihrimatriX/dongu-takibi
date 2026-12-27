import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Keyboard, Pressable, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { IconName } from '../core/icons';
import { tap } from '../platform/touch';
import { Icon, TIGHT, Txt } from './base';
import { useTheme } from './theme';

const HEIGHT = 64;
const PAD = 6;
const CELL = 88;

/** Çubuğun ekranın altından kapladığı yer; sayfanın sonu ve bildirim yazısı bunun üstünde kalır. */
export function useTabBarSpace() {
  const { bottom } = useSafeAreaInsets();
  return HEIGHT + gap(bottom);
}
const gap = (bottom: number) => (bottom ? bottom + 8 : 16);

/** Ekranın kenarında zemine doğru silinen şerit; `stops` yukarıdan aşağıya [yer, örtücülük]. */
export function Fade({ id, stops, style }: { id: string; stops: [at: number, cover: number][]; style: ViewStyle }) {
  const t = useTheme();
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0 }, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {stops.map(([at, cover]) => <Stop key={at} offset={at} stopColor={t.bg} stopOpacity={cover} />)}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setOpen(true)), Keyboard.addListener('keyboardDidHide', () => setOpen(false))];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return open;
}

/** Seçili sekmenin arkasındaki kapsül yeni sekmeye kayar; hareket azaltılmışsa doğrudan geçer. */
function useSlide(index: number) {
  const at = useRef(new Animated.Value(index)).current;
  const still = useRef(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => true).then((on) => { still.current = on; });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => { still.current = on; });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (still.current) at.setValue(index);
    else Animated.spring(at, { toValue: index, stiffness: 380, damping: 32, mass: 1, useNativeDriver: true }).start();
  }, [at, index]);
  return at;
}

export type Tab<T extends string> = { view: T; title: string; icon: IconName };

/** İçeriğin üstünde yüzen alt menü. Klavye açıkken yazılan yeri kapatmasın diye gizlenir. */
export function TabBar<T extends string>({ tabs, view, onSelect }: { tabs: Tab<T>[]; view: T; onSelect: (view: T) => void }) {
  const t = useTheme();
  const { bottom, left, right } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const index = Math.max(0, tabs.findIndex((x) => x.view === view));
  const slide = useSlide(index);
  const typing = useKeyboardOpen();
  if (typing) return null;
  const cell = Math.min(CELL, (width - left - right - 32 - PAD * 2 - 2) / tabs.length);
  const fade = HEIGHT + gap(bottom) + 24;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: fade, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: gap(bottom) }}>
      {/* Alttan geçen yazılar çubuğun çevresinde yumuşakça silinir. */}
      <Fade id="alt" stops={[[0, 0], [0.55, 0.72], [1, 0.96]]} style={{ top: 0, bottom: 0 }} />
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row', height: HEIGHT, padding: PAD, borderRadius: HEIGHT / 2, borderWidth: 1, borderColor: t.line,
          backgroundColor: t.card, elevation: 6, shadowColor: '#000000', shadowOpacity: 0.16, shadowRadius: 14, shadowOffset: { width: 0, height: 4 },
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', left: PAD, top: PAD, bottom: PAD, width: cell, borderRadius: HEIGHT / 2, backgroundColor: t.soft,
            transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, cell] }) }],
          }}
        />
        {tabs.map((x) => {
          const on = x.view === view;
          const color = on ? t.acc : t.mut;
          return (
            <Pressable
              key={x.view}
              testID={`sekme-${x.view}`}
              accessibilityRole="tab"
              accessibilityLabel={x.title}
              accessibilityState={{ selected: on }}
              onPress={() => { if (!on) tap(); onSelect(x.view); }}
              style={({ pressed }) => ({ width: cell, alignItems: 'center', justifyContent: 'center', gap: 1, transform: [{ scale: pressed ? 0.94 : 1 }] })}
            >
              <Icon name={x.icon} size={23} color={color} />
              <Txt size={12.5} line={16} w={on ? 600 : 500} c={color} numberOfLines={1} maxFontSizeMultiplier={TIGHT}>{x.title}</Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
