import { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { HIDDEN_TEXT } from '../core/lists';
import type { Settings } from '../core/types';
import { syncNow } from '../background';
import { allowReminders, askOnTime, onTime, remindersAllowed, showSample } from '../platform/notify';
import { hold, openSheet, setSettings, useStore, type Sheet } from '../store';
import { Button, Card, LinkButton, Notice, Options, RowButton, Txt } from '../ui/base';
import { Group, Input } from '../ui/Field';
import { Panel } from '../ui/Panel';
import { PickerField } from '../ui/PickerField';

export const askPermission = () => hold(allowReminders);
export const Blocked = () => (
  <Notice title="Telefon bildirimlere izin vermiyor.">
    <Txt>Açmak için telefonun ayarlarında bu uygulamanın bildirimlerine izin ver.</Txt>
    <LinkButton title="Telefonun ayarlarını aç" onPress={() => void hold(() => Linking.openSettings()).catch(() => undefined)} id="izin-ac" />
  </Notice>
);

/**
 * Açık bir hatırlatma varken telefonun engelini söyler: bildirim izni sonradan kapanmış ya da
 * tam saatinde bildirme izni verilmemiş olabilir. Ayarlardan dönünce yeniden bakar.
 */
export function PhoneLimits({ on }: { on: boolean }) {
  const [state, setState] = useState<'ok' | 'blocked' | 'late'>('ok');
  useEffect(() => {
    if (!on) return setState('ok');
    let live = true;
    const look = async () => {
      const next = !(await remindersAllowed()) ? 'blocked' : (await onTime()) ? 'ok' : 'late';
      if (live) setState(next);
    };
    void look();
    const sub = AppState.addEventListener('change', (x) => { if (x === 'active') void look(); });
    return () => { live = false; sub.remove(); };
  }, [on]);
  if (state === 'ok') return null;
  if (state === 'blocked') return <Blocked />;
  const allow = async () => {
    if (!(await hold(askOnTime))) return;
    setState('ok');
    void syncNow();
  };
  return (
    <Notice title="Hatırlatma biraz gecikebilir.">
      <Txt>Telefon, pili korumak için bildirimi birkaç dakika bekletebilir. Tam saatinde gelsin istersen izin ver.</Txt>
      <LinkButton title="Tam saatinde gelsin" onPress={() => void allow()} id="tam-saat" />
    </Notice>
  );
}

export function RemindersSheet({ back }: { back?: Sheet }) {
  const s = useStore((x) => x.data.plan.ayar);
  const pregnant = useStore((x) => !!x.data.plan.geb);
  const meds = useStore((x) => x.data.plan.ilac.length);
  const ready = useStore((x) => !!x.calc.cycle.next);
  const [blocked, setBlocked] = useState(false);
  const flip = async (k: 'regl' | 'uyari' | 'ran' | 'ruh') => {
    if (s[k]) return void setSettings({ [k]: false } as Partial<Settings>);
    const answer = await askPermission();
    setBlocked(answer === 'blocked');
    if (answer === 'ok') setSettings({ [k]: true } as Partial<Settings>);
  };
  const sample = async () => {
    const answer = await askPermission();
    setBlocked(answer === 'blocked');
    if (answer !== 'ok') return;
    await showSample(s.gizli ? s.gizliMetin || HIDDEN_TEXT : 'Reglin yaklaşıyor', s.gizli ? 'Görmek için aç.' : `Yaklaşık ${s.gun} gün kaldı.`).catch(() => undefined);
  };
  const time = s.regl || s.uyari;
  return (
    <Panel title="Hatırlatıcılar" sub="Telefon kurar, internet gerekmez." back={back} footer={<Button title="Tamam" onPress={() => openSheet(back ?? null)} id="tamam" />}>
      {blocked ? <Blocked /> : <PhoneLimits on={s.ruh || (pregnant ? s.ran : s.regl || s.uyari)} />}
      {pregnant ? (
        <>
          <Card><RowButton first title="Randevudan bir gün önce haber ver" on={s.ran} onPress={() => void flip('ran')} id="hat-ran" /></Card>
          {s.ran && <PickerField key="saat" mode="time" label="Saat" value={s.saat} onChange={(saat) => setSettings({ saat })} />}
        </>
      ) : (
        <>
          <Card>
            <RowButton first title="Regl yaklaşınca haber ver" on={s.regl} onPress={() => void flip('regl')} id="hat-regl" />
            <RowButton title="Ön uyarı" sub="Bir belirti hep aynı günlerde geliyorsa iki gün önce haber verir." on={s.uyari} onPress={() => void flip('uyari')} id="hat-uyari" />
          </Card>
          {s.regl && !ready && <Txt mut size={15}>Tahmin başladığında çalışır.</Txt>}
          {s.regl && (
            <Group title="Kaç gün önce?">
              <Options id="hat-gun" label="Kaç gün önce" radio options={[[1, '1'], [2, '2'], [3, '3'], [5, '5']] as const} on={(v) => v === s.gun} onPress={(gun) => setSettings({ gun })} />
            </Group>
          )}
          {time && <PickerField key="saat" mode="time" label="Saat" value={s.saat} onChange={(saat) => setSettings({ saat })} />}
        </>
      )}
      <Card><RowButton first title="Akşamları nasılsın diye sor" sub="Ruh halini yazdığın gün sormaz." on={s.ruh} onPress={() => void flip('ruh')} id="hat-ruh" /></Card>
      {s.ruh && <PickerField key="ruh" mode="time" label="Sorma saati" value={s.ruhSaat} onChange={(ruhSaat) => setSettings({ ruhSaat })} />}
      <Card><RowButton first title="İlaç ve vitaminler" sub={meds ? `${meds} tane var, saatleri kendi içinde` : 'Ekleyip saatinde hatırlatma kurabilirsin'} onPress={() => openSheet({ kind: 'meds', back: { kind: 'reminders', back } })} id="hat-ilac" /></Card>
      <Card><RowButton first title="Bildirimde konu yazmasın" sub={`Kilit ekranında yalnızca “${s.gizliMetin || HIDDEN_TEXT}” görünür.`} on={s.gizli} onPress={() => setSettings({ gizli: !s.gizli })} id="hat-gizli" /></Card>
      {s.gizli && <HiddenText />}
      <LinkButton title="Bildirim örneğini göster" onPress={() => void sample()} id="hat-ornek" style={{ alignSelf: 'center' }} />
    </Panel>
  );
}
/** Gizli bildirimin yazısını kişi seçer. */
function HiddenText() {
  const saved = useStore((x) => x.data.plan.ayar.gizliMetin);
  const [text, setText] = useState(saved);
  const save = () => { if (text.trim() !== saved) setSettings({ gizliMetin: text.trim() }); };
  return (
    <View style={{ gap: 6 }}>
      <Group title="Yerine ne yazsın?">
        <Input value={text} onChangeText={setText} onBlur={save} onSubmitEditing={save} placeholder={HIDDEN_TEXT} maxLength={40} accessibilityLabel="Gizli bildirimin yazısı" returnKeyType="done" testID="gizli-metin" />
      </Group>
    </View>
  );
}
