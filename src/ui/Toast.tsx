import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hideToast, useStore } from '../store';
import { Tap, Txt } from './base';
import { useTabBarSpace } from './TabBar';
import { useTheme } from './theme';

/** Altta, menünün üstünde durur. Pencere açıkken üste çıkar, pencerenin düğmelerini örtmez. */
export function Toast() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const space = useTabBarSpace();
  const toast = useStore((s) => s.toast);
  const over = useStore((s) => !!s.sheet);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hideToast(toast.id), toast.undo ? 8000 : Math.max(3500, toast.text.length * 80));
    return () => clearTimeout(timer);
  }, [toast]);
  if (!toast) return null;
  return (
    <View
      pointerEvents="box-none"
      style={[{ position: 'absolute', left: 16, right: 16, alignItems: 'center' }, over ? { top: inset.top + 8 } : { bottom: space + 12 }]}
    >
      <View
        pointerEvents={toast.undo ? 'auto' : 'none'}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={{ flexDirection: 'row', alignItems: 'center', maxWidth: 560, minHeight: 52, paddingVertical: 4, paddingLeft: 18, paddingRight: toast.undo ? 8 : 18, borderRadius: 26, backgroundColor: t.ink }}
      >
        <Txt c={t.bg} style={{ flexShrink: 1 }}>{toast.text}</Txt>
        {toast.undo && (
          <Tap onPress={toast.undo} style={{ paddingHorizontal: 12, marginLeft: 6 }} id="geri-al">
            <Txt c={t.bg} w={600} style={{ textDecorationLine: 'underline' }}>Geri al</Txt>
          </Tap>
        )}
      </View>
    </View>
  );
}
