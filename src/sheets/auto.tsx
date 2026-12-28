import { useState } from 'react';
import { moveAuto, backupNow, startAuto, stopAuto } from '../auto';
import { EVERY, KEEP, type Auto, type Every } from '../core/auto';
import { fmtFull } from '../core/date';
import { SECRET_MIN } from '../core/secret';
import type { Day } from '../core/types';
import { pickFolder, type Folder } from '../platform/file';
import { hold, openSheet, say, setAuto, useStore, type Sheet } from '../store';
import { Button, Card, LinkButton, Notice, Options, RowButton, Txt } from '../ui/base';
import { Group } from '../ui/Field';
import { Panel } from '../ui/Panel';
import { Secret } from './privacy';

/** Ayarlar'daki satırın altı. */
export function autoText(a: Auto | null, today: Day): string {
  if (!a) return 'Kapalı';
  if (a.hata) return 'Son yedek alınamadı';
  return `${EVERY.find((x) => x[0] === a.gun)![1]}, son: ${a.son === null ? 'yok' : a.son === today ? 'bugün' : fmtFull(a.son)}`;
}
const NO_FOLDER = 'Bu klasöre yazılamadı. Başka bir klasör seç.';
/** Vazgeçilirse null; seçici hiç açılamazsa da ekran bozulmaz. */
const choose = (): Promise<Folder | null> => hold(pickFolder).catch(() => { say('Klasör seçme ekranı açılamadı'); return null; });
const Often = ({ value, onChange }: { value: Every; onChange: (x: Every) => void }) => (
  <Group title="Ne sıklıkla?">
    <Options id="oto-gun" label="Ne sıklıkla" radio options={EVERY} on={(v) => v === value} onPress={onChange} />
  </Group>
);

export function AutoSheet({ back }: { back?: Sheet }) {
  const a = useStore((s) => s.auto);
  return a ? <On a={a} back={back} /> : <Off back={back} />;
}
function Off({ back }: { back?: Sheet }) {
  const [gun, setGun] = useState<Every>(7);
  const [one, setOne] = useState('');
  const [two, setTwo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const start = async () => {
    if (busy) return;
    if (one.trim().length < SECRET_MIN) return setError(`Şifre en az ${SECRET_MIN} karakter olsun.`);
    if (one !== two) return setError('İki şifre aynı değil.');
    setBusy(true);
    const folder = await choose();
    const ok = !!folder && (await startAuto(one, gun, folder).catch(() => false));
    if (ok) return say('Otomatik yedek açıldı, ilki alındı');
    setBusy(false);
    if (folder) setError(NO_FOLDER);
  };
  return (
    <Panel title="Otomatik yedek" sub="Kayıtların şifrelenir ve seçtiğin klasöre kendiliğinden yazılır." back={back} dirty={!!one}>
      <Often value={gun} onChange={setGun} />
      <Secret value={one} onChange={(x) => { setOne(x); setError(''); }} label="Yedeklerin şifresi" id="oto-sifre" />
      <Secret value={two} onChange={(x) => { setTwo(x); setError(''); }} label="Bir kez daha" id="oto-sifre2" />
      <Txt mut size={15}>Bu şifreyi bir yere yaz. Unutursan yedekler açılamaz, uygulama da sana gösteremez.</Txt>
      {!!error && <Txt w={600} accessibilityLiveRegion="polite">{error}</Txt>}
      <Button title={busy ? 'Hazırlanıyor' : 'Klasör seç ve başlat'} onPress={() => void start()} id="oto-basla" />
      <Txt mut size={15}>Açılan ekranda yeni bir klasör oluşturabilirsin. SD kart varsa onu seçmek daha güvenlidir.</Txt>
    </Panel>
  );
}
function On({ a, back }: { a: Auto; back?: Sheet }) {
  const today = useStore((s) => s.today);
  const [busy, setBusy] = useState(false);
  const run = async (job: () => Promise<string | null>) => {
    if (busy) return;
    setBusy(true);
    const text = await job().catch(() => NO_FOLDER);
    setBusy(false);
    if (text) say(text);
  };
  const move = () => run(async () => {
    const folder = await choose();
    return folder && ((await moveAuto(folder)) ? 'Yedek yeni klasöre alındı' : NO_FOLDER);
  });
  const now = () => run(async () => ((await backupNow()) ? 'Yedek alındı' : 'Yedek alınamadı'));
  return (
    <Panel title="Otomatik yedek" sub="Kayıtların şifrelenir ve seçtiğin klasöre kendiliğinden yazılır." back={back} footer={<Button title="Tamam" onPress={() => openSheet(back ?? null)} id="tamam" />}>
      {a.hata && (
        <Notice title="Son yedek alınamadı.">
          <Txt>Klasör silinmiş, taşınmış ya da dolmuş olabilir. Yeniden denenecek; istersen başka bir klasör seç.</Txt>
          <LinkButton title="Klasör seç" onPress={() => void move()} id="oto-duzelt" />
        </Notice>
      )}
      <Card>
        <RowButton icon="indir" first title="Şimdi yedekle" sub={busy ? 'Yazılıyor' : a.son === null ? 'Henüz yedek yok' : `Son yedek: ${a.son === today ? 'bugün' : fmtFull(a.son)}`} onPress={() => void now()} id="oto-simdi" />
        <RowButton icon="kutular" title="Klasör" sub={a.ad} onPress={() => void move()} id="oto-klasor" />
      </Card>
      <Often value={a.gun} onChange={(gun) => { if (!setAuto({ ...a, gun })) say('Kaydedilemedi, telefonda yer kalmamış olabilir'); }} />
      <Txt mut size={15}>Sırası geldiğinde, uygulamadan çıkarken alınır. Klasörde son {KEEP} yedek durur, daha eskisi silinir.</Txt>
      {a.telefonda && (
        <Notice title="Bu klasör telefonun içinde.">
          <Txt>Uygulama silinirse yedek kalır, ama telefon kaybolursa o da gider. Ara sıra telefonun dışına da bir kopya al.</Txt>
          <LinkButton title="Telefonun dışına kopya al" onPress={() => openSheet({ kind: 'backup', back: { kind: 'auto', back } })} id="oto-disari" />
        </Notice>
      )}
      <LinkButton title="Otomatik yedeği kapat" onPress={() => { stopAuto(); say('Otomatik yedek kapatıldı, dosyalar klasörde duruyor'); }} id="oto-kapat" style={{ alignSelf: 'center' }} />
      <Txt mut size={15} center>Şifreyi değiştirmek için kapatıp yeniden aç.</Txt>
    </Panel>
  );
}
