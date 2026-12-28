import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { Animated, BackHandler, Easing, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getState, openSheet, type Sheet } from '../store';
import { IconButton, Txt } from './base';
import { useTheme } from './theme';

type Props = {
  title: string;
  sub?: string;
  children: ReactNode;
  /** Kaydırınca da görünen alt bölüm. */
  footer?: ReactNode;
  /** Geri tuşunun ve oklu düğmenin gideceği pencere; yoksa kapanır. */
  back?: Sheet;
  /** Aynı pencerenin içinde bir adım geri; verilirse `back` yalnız oku gösterir. */
  onBack?: () => void;
  /** Yazılmış ama kaydedilmemiş bir şey varsa boşluğa dokunmak pencereyi kapatmaz. */
  dirty?: boolean;
  /** Kaydedilmemiş yazıyla çıkılınca çalışır. */
  onLose?: () => void;
  /** Pencerenin içini kaydırmak için. */
  scroll?: Ref<ScrollViewInstance>;
};

/** Alttan açılan pencere. Ekran okuyucu için arkadaki ekranı `App` gizler. */
export function Panel({ title, sub, children, footer, back, onBack, dirty, onLose, scroll }: Props) {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  /** Başlık ve kapatma düğmesi kaydırınca da yerinde durur; dar ekranda yer kalsın diye içerikle birlikte kayar. */
  const pinned = height / Math.max(1, fontScale) >= 700;
  const move = useRef(new Animated.Value(back ? 1 : 0)).current;
  const go = (to: Sheet | null) => {
    Keyboard.dismiss();
    openSheet(to);
    if (dirty) onLose?.();
  };
  const leave = () => (onBack ? onBack() : go(back ?? null));
  const close = () => go(null);

  useEffect(() => {
    Animated.timing(move, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [move]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      /* Kilitliyken geri tuşu altta kalan pencereyi değil uygulamayı kapatır. */
      if (getState().locked) return false;
      leave();
      return true;
    });
    return () => sub.remove();
  });

  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
      {back && <IconButton name="sol" label="Geri" fill onPress={leave} id="geri" />}
      <View style={{ flex: 1, paddingTop: back ? 6 : 0 }}>
        <Txt accessibilityRole="header" size={23} w={600} line={29}>{title}</Txt>
        {!!sub && <Txt mut>{sub}</Txt>}
      </View>
      <IconButton name="kapat" label="Kapat" fill onPress={close} id="kapat" />
    </View>
  );

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#140d10', opacity: move.interpolate({ inputRange: [0, 1], outputRange: [0, 0.62] }) }]} />
      {/* Üst boşluk klavye açılınca da kalır; yoksa pencere saat çubuğunun altına uzar ve Kapat düğmesine dokunulamaz. */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end', paddingTop: inset.top + 8 }}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => (dirty ? Keyboard.dismiss() : close())}
          accessible={false}
          importantForAccessibility="no"
          testID="arka"
        />
        <Animated.View
          style={{
            width: '100%', maxWidth: 600, alignSelf: 'center', flexShrink: 1, maxHeight: height - inset.top - 24,
            backgroundColor: t.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden',
            borderWidth: t.dark ? 1 : 0, borderBottomWidth: 0, borderColor: t.line,
            transform: [{ translateY: move.interpolate({ inputRange: [0, 1], outputRange: [Math.min(420, height * 0.6), 0] }) }],
          }}
        >
          {pinned && <View style={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 12 }}>{head}</View>}
          <ScrollView
            ref={scroll}
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{ padding: 16, paddingTop: pinned ? 4 : 20, paddingBottom: footer ? 16 : 16 + inset.bottom, gap: 18 }}
            keyboardShouldPersistTaps="handled"
          >
            {!pinned && head}
            {children}
          </ScrollView>
          {footer && <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 + inset.bottom, backgroundColor: t.bg }}>{footer}</View>}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}
