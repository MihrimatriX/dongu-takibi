import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, type ReactNode } from 'react';
import { AppState, BackHandler, Keyboard, Linking, ScrollView, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { syncNow } from './background';
import type { IconName } from './core/icons';
import { clearShown } from './platform/notify';
import { refreshWidget } from './platform/widget';
import { Analysis } from './screens/Analysis';
import { Calendar } from './screens/Calendar';
import { LockScreen } from './screens/LockScreen';
import { Settings } from './screens/Settings';
import { Today } from './screens/Today';
import { Welcome } from './screens/Welcome';
import { Sheets } from './sheets';
import { endDemo, getState, onLeave, onReturn, openLink, setView, tick, useStore, type View as ViewName } from './store';
import { Icon, LinkButton, Tap, TIGHT, Txt } from './ui/base';
import { useAppFonts } from './ui/fonts';
import { ThemeProvider, useTheme } from './ui/theme';
import { Toast } from './ui/Toast';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const TABS: { view: ViewName; title: string; icon: IconName }[] = [
  { view: 'bugun', title: 'Bugün', icon: 'bugun' },
  { view: 'takvim', title: 'Takvim', icon: 'takvim' },
  { view: 'analiz', title: 'Analiz', icon: 'analiz' },
  { view: 'ayar', title: 'Ayarlar', icon: 'ayar' },
];
const SCREENS: Record<ViewName, () => ReactNode> = {
  bugun: () => <Today />, takvim: () => <Calendar />, analiz: () => <Analysis />, ayar: () => <Settings />,
};

function DemoBar() {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, backgroundColor: t.fill, paddingLeft: 14, paddingRight: 12 }}>
      <Txt size={15} style={{ flex: 1, paddingVertical: 10 }}>Örnek kayıtlara bakıyorsun. Yaptıkların kaydedilmez.</Txt>
      <LinkButton title="Kapat" onPress={endDemo} id="ornek-kapat" style={{ alignSelf: 'center' }} />
    </View>
  );
}
function Page({ children }: { children: ReactNode }) {
  const inset = useSafeAreaInsets();
  const demo = useStore((s) => s.demo);
  return (
    <ScrollView
      contentContainerStyle={{ width: '100%', maxWidth: 620, alignSelf: 'center', padding: 16, paddingTop: inset.top + 16, paddingBottom: 32, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      {demo && <DemoBar />}
      {children}
    </ScrollView>
  );
}

function Tabs({ view }: { view: ViewName }) {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', justifyContent: 'center', borderTopWidth: 1, borderTopColor: t.line, backgroundColor: t.bg, paddingBottom: inset.bottom }}>
      {TABS.map((x) => {
        const on = x.view === view;
        return (
          <Tap key={x.view} id={`sekme-${x.view}`} role="tab" state={{ selected: on }} label={x.title} onPress={() => setView(x.view)} style={{ flex: 1, maxWidth: 155, minHeight: 60, alignItems: 'center', gap: 2 }}>
            <Icon name={x.icon} size={24} color={on ? t.acc : t.mut} />
            <Txt size={13} line={17} w={on ? 600 : 500} c={on ? t.acc : t.mut} maxFontSizeMultiplier={TIGHT}>{x.title}</Txt>
          </Tap>
        );
      })}
    </View>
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
    /* Uygulama öne gelince gün değişmiş olabilir; açık dururken de dakikada bir bakılır. */
    const wake = () => {
      onReturn();
      tick();
      clearShown();
      refreshWidget();
      void syncNow();
    };
    wake();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') wake();
      else if (s === 'background') onLeave();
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
              <Page key={view}>{SCREENS[view]()}</Page>
              <Tabs view={view} />
            </>
          )}
          {/* Kaydırılan yazılar saatin altına girmesin. */}
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: inset.top, backgroundColor: t.bg }} />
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
      <ThemeProvider><Shell /></ThemeProvider>
    </SafeAreaProvider>
  );
}
