import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { Group, Input } from '../ui/Field';
import { edit, openSheet, startDemo, useStore } from '../store';
import { Button, Card, LinkButton, RowButton, Txt } from '../ui/base';
import { PickerField } from '../ui/PickerField';

export function Welcome() {
  const T = useStore((s) => s.today);
  const [first, setFirst] = useState(T - 10);
  const [len, setLen] = useState('');
  const [error, setError] = useState('');
  const go = () => {
    const usual = A.usualOf(len);
    if (typeof usual === 'string') return setError(usual);
    edit((d) => A.begin(d, T, first, A.FIRST_BLEED, usual), { say: `Kaydedildi, regl ${A.FIRST_BLEED} gün varsayıldı`, sheet: null, view: 'bugun' });
  };
  return (
    <>
      <View style={{ gap: 6 }}>
        <Txt size={32} line={38} w={700} accessibilityRole="header">Hoş geldin</Txt>
        <Txt>İsim ya da e-posta gerekmiyor. Yazdıkların bu telefondan çıkmaz.</Txt>
      </View>
      <Card pad>
        <PickerField mode="date" label="Son reglin ne zaman başladı?" value={first} onChange={setFirst} min={T - A.FIRST_MAX} max={T} />
        <Group title="Döngün genelde kaç gün sürüyor?">
          <Input value={len} onChangeText={(x) => { setLen(x); setError(''); }} keyboardType="number-pad" maxLength={2} placeholder="Örneğin 28" accessibilityLabel="Döngün genelde kaç gün sürüyor" returnKeyType="done" testID="uzunluk" />
          <Txt mut size={15}>Bilmiyorsan boş bırak. O zaman tahmin üç döngü kaydından sonra başlar.</Txt>
        </Group>
        {!!error && <Txt w={600} size={15} accessibilityLiveRegion="polite">{error}</Txt>}
        <Button title="Başla" onPress={go} id="basla" />
      </Card>
      <Card>
        <RowButton icon="kalp" first title="Hamilelik takvimiyle başla" sub="Haftalar, kontroller ve randevular" onPress={() => openSheet({ kind: 'pregnancy' })} id="basla-hamilelik" />
        <RowButton icon="yukle" title="Yedeğim var" sub="Dosyadan geri yükle" onPress={() => openSheet({ kind: 'restore' })} id="basla-yedek" />
        <RowButton icon="bugun" title="Önce örnek kayıtlarla gez" sub="Hiçbir şey kaydedilmez" onPress={() => startDemo(false)} id="basla-ornek" />
      </Card>
      <LinkButton title="Hamilelik örneğine bak" onPress={() => startDemo(true)} id="basla-ornek-h" style={{ alignSelf: 'center' }} />
      <Txt mut size={15} center>Tahminler tıbbi tavsiye ya da korunma yöntemi değildir.</Txt>
    </>
  );
}
