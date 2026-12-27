import { useEffect, useState } from 'react';
import { AppState, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { waitLeft, waitText } from '../core/lock';
import { checkPin, eraseAll, unlock, unlockWithBody, useStore } from '../store';
import { Button, Head, Icon, LinkButton, Txt } from '../ui/base';
import { PinPad } from '../ui/PinPad';
import { useTheme } from '../ui/theme';

/** Bekleme süresini saniye saniye sayar. */
function useWait(until: number) {
  const lock = useStore((s) => s.lock);
  const [left, setLeft] = useState(() => waitLeft(lock, Date.now()));
  useEffect(() => {
    const read = () => setLeft(waitLeft(lock, Date.now()));
    read();
    if (!until) return;
    const id = setInterval(read, 1000);
    return () => clearInterval(id);
  }, [until, lock]);
  return left;
}

export function LockScreen() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const lock = useStore((s) => s.lock);
  const [text, setText] = useState('');
  const [forgot, setForgot] = useState(false);
  const wait = useWait(lock.bekle);

  /* Parmak izi ekranı, uygulama gerçekten öndeyken bir kez kendiliğinden açılır. */
  useEffect(() => {
    if (!lock.bio) return;
    if (AppState.currentState === 'active') {
      void unlockWithBody();
      return;
    }
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      sub.remove();
      void unlockWithBody();
    });
    return () => sub.remove();
  }, [lock.bio]);

  const enter = async (pin: string) => {
    if (await checkPin(pin)) return unlock();
    setText('Şifre yanlış, tekrar dene.');
  };
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: t.dark ? t.bg : t.soft }]} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24, paddingTop: inset.top + 24, paddingBottom: inset.bottom + 24, gap: 20 }}>
        {forgot ? (
          <View style={{ width: '100%', maxWidth: 420, gap: 14 }}>
            <Head size={24}>Şifreyi unuttun mu?</Head>
            <Txt>Şifre yalnız bu telefonda durduğu için yenisi gönderilemez. Devam etmek için uygulamadaki her şeyi silip baştan başlayabilirsin.</Txt>
            <Txt>Bir yedek dosyan varsa kayıtlarını sonra ondan geri yükleyebilirsin.</Txt>
            <Button title="Geri dön" onPress={() => setForgot(false)} id="unuttum-geri" />
            <Button title="Her şeyi sil ve baştan başla" kind="danger" onPress={eraseAll} id="unuttum-sil" />
          </View>
        ) : (
          <>
            <Icon name="kilit" size={34} color={t.acc} />
            <Head size={24} center>Şifreni gir</Head>
            <Txt mut center accessibilityLiveRegion="polite" style={{ minHeight: 24 }}>
              {wait ? `Çok fazla yanlış deneme. ${waitText(wait)} sonra yeniden dene.` : text}
            </Txt>
            <PinPad onFull={enter} disabled={wait > 0} left={lock.bio ? { title: 'Parmak izi ya da yüz', icon: 'parmak', onPress: () => void unlockWithBody() } : undefined} />
            <LinkButton title="Şifremi unuttum" onPress={() => setForgot(true)} id="unuttum" style={{ alignSelf: 'center' }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}
