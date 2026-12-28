import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, AppState, BackHandler, Keyboard, KeyboardAvoidingView, Linking, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { backupIfDue } from './auto';
import { syncNow } from './background';
import { clearShown } from './platform/notify';
import { refreshWidget } from './platform/widget';
import { Analysis } from './screens/Analysis';
import { Calendar } from './screens/Calendar';
import { Guide } from './screens/Guide';
import { LockScreen } from './screens/LockScreen';
import { Settings } from './screens/Settings';
import { Today } from './screens/Today';
import { Welcome } from './screens/Welcome';
import { Sheets } from './sheets';
import { endDemo, getState, onLeave, onReturn, openLink, setView, tick, useStore, type View as ViewName } from './store';
import { LinkButton, Txt } from './ui/base';
import { useAppFonts } from './ui/fonts';
import { ThemeProvider, useTheme } from './ui/theme';
import { Rescue } from './ui/Rescue';
import { Fade, TabBar, useTabBarSpace, type Tab } from './ui/TabBar';
import { Toast } from './ui/Toast';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const TABS: Tab<ViewName>[] = [
  { view: 'bugun', title: 'Bugün', icon: 'bugun' },
  { view: 'takvim', title: 'Takvim', icon: 'takvim' },
  { view: 'analiz', title: 'Analiz', icon: 'analiz' },
  { view: 'rehber', title: 'Rehber', icon: 'kitap' },
  { view: 'ayar', title: 'Ayarlar', icon: 'ayar' },
];
const SCREENS: Record<ViewName, () => ReactNode> = {
  bugun: () => <Today />, takvim: () => <Calendar />, analiz: () => <Analysis />, rehber: () => <Guide />, ayar: () => <Settings />,
};

function DemoBar() {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, backgroundColor: t.fill, paddingLeft: 16, paddingRight: 12 }}>
      <Txt size={15} style={{ flex: 1, paddingVertical: 10 }}>Örnek kayıtlara bakıyorsun. Yaptıkların kaydedilmez.</Txt>
      <LinkButton title="Kapat" onPress={endDemo} id="ornek-kapat" style={{ alignSelf: 'center' }} />
    </View>
  );
}
/** Açık sekmeye bir daha dokununca sayfa başa döner. */
let toTop: (() => void) | undefined;
let opened = false;
const select = (next: ViewName) => (getState().view === next ? toTop?.() : setView(next));

function Page({ children, bar }: { children: ReactNode; bar?: boolean }) {
  const inset = useSafeAreaInsets();
  const space = useTabBarSpace();
  const demo = useStore((s) => s.demo);
  const scroll = useRef<ScrollViewInstance>(null);
  /* Sekme değişince yeni sayfa kısaca belirir; uygulama açılırken beklenmez. */
  const show = useRef(new Animated.Value(opened ? 0 : 1)).current;
  useEffect(() => {
    if (opened) Animated.timing(show, { toValue: 1, duration: 150, useNativeDriver: true }).start();
    opened = true;
    toTop = () => scroll.current?.scrollTo({ y: 0, animated: true });
    return () => { toTop = undefined; };
  }, [show]);
  return (
    <Animated.View style={{ flex: 1, opacity: show }}>
      {/* Klavye açılınca sayfa kısalır, yazılan kutu klavyenin altında kalmaz. */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{
            width: '100%', maxWidth: 620, alignSelf: 'center', gap: 16, paddingTop: inset.top + 16, paddingBottom: bar ? space + 24 : inset.bottom + 32,
            paddingLeft: inset.left + 16, paddingRight: inset.right + 16,
          }}
          scrollIndicatorInsets={{ bottom: bar ? space : 0 }}
          keyboardShouldPersistTaps="handled"
        >
          {demo && <DemoBar />}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const hiddenIf = (on: boolean) => ({ importantForAccessibility: on ? 'no-hide-descendants' : 'auto', accessibilityElementsHidden: on }) as const;

function Shell() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const view = useStore((s) => s.view);
  const fresh = useStore((s) => !s.data.plan.basladi);
  const covered = useStore((s) => !!s.sheet);
  const locked = useStore((s) => s.locked);

  useEffect(() => void SystemUI.setBackgroundColorAsync(t.bg).catch(() => undefined), [t.bg]);
  useEffect(() => {
    if (view === 'bugun') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (getState().locked) return false;
      setView('bugun');
      return true;
    });
    return () => sub.remove();
  }, [view]);
  useEffect(() => {
    if (locked) Keyboard.dismiss();
  }, [locked]);
  useEffect(() => {
    /* Geri tuşu klavyeyi kapatır ama kutuyu odakta bırakır. Kutu bırakılınca yazılan hemen kaydedilir. */
    const sub = Keyboard.addListener('keyboardDidHide', () => Keyboard.dismiss());
    return () => sub.remove();
  }, []);
  useEffect(() => {
    /* Uygulama öne gelince gün değişmiş olabilir; açık dururken de dakikada bir bakılır. */
    const wake = () => {
      onReturn();
      tick();
      clearShown();
      refreshWidget();
      void syncNow();
      /* Yedek çıkarken alınır, o gün yazılanlar da girer. Çıkarken alınamadıysa ertesi gün açılışta alınır. */
      void backupIfDue(1);
    };
    wake();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') wake();
      else if (s === 'background') {
        onLeave();
        void backupIfDue();
      }
    });
    const timer = setInterval(tick, 60_000);
    return () => { sub.remove(); clearInterval(timer); };
  }, []);
  useEffect(() => {
    void Linking.getInitialURL().then((url) => url && openLink(url));
    const sub = Linking.addEventListener('url', ({ url }) => openLink(url));
    return () => sub.remove();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark || (covered && !locked) ? 'light' : 'dark'} />
      {/* Kilitliyken altta kalan ekran çizili durur ki yarım kalan yazı kaybolmasın; üstü kapalıdır. */}
      <View style={{ flex: 1, opacity: locked ? 0 : 1 }} pointerEvents={locked ? 'none' : 'auto'} {...hiddenIf(locked)}>
        <View style={{ flex: 1 }} {...hiddenIf(covered || locked)}>
          {fresh ? <Page><Welcome /></Page> : (
            <>
              <Page key={view} bar>{SCREENS[view]()}</Page>
              <TabBar tabs={TABS} view={view} onSelect={select} />
            </>
          )}
          {/* Kaydırılan yazılar saatin altına girmesin, üstte yumuşakça silinsin. */}
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: inset.top, backgroundColor: t.bg }} />
          <Fade id="ust" stops={[[0, 1], [1, 0]]} style={{ top: inset.top, height: 14 }} />
        </View>
        <Sheets />
        <Toast />
      </View>
      {locked && <LockScreen />}
    </View>
  );
}

export function App() {
  const show = useAppFonts();
  /* Açılış ekranı, ilk sayfa gerçekten çizilince kalksın; hemen kaldırılınca arada boş bir ekran görünüyor. */
  useEffect(() => {
    if (!show) return;
    let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => SplashScreen.hide()); });
    return () => cancelAnimationFrame(id);
  }, [show]);
  if (!show) return null;
  return (
    <SafeAreaProvider>
      <Rescue><ThemeProvider><Shell /></ThemeProvider></Rescue>
    </SafeAreaProvider>
  );
}
