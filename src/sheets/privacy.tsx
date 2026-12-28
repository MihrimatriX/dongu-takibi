import app from '../../app.json';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import { decodeBackup, encodeBackup } from '../core/codec';
import { fmtFull, iso } from '../core/date';
import { doctorReport, reportHtml, reportText } from '../core/doctor';
import { DELAYS, hasPin, waitLeft, waitText } from '../core/lock';
import { SECRET_MIN, unwrap, wrap, type Sealed } from '../core/secret';
import type { Data } from '../core/types';
import { canSeal, seal, unseal } from '../platform/cipher';
import { openFile, saveFile } from '../platform/file';
import { askBody, canUseBody } from '../platform/guard';
import { printPage } from '../platform/print';
import { changeLock, checkPin, eraseAll, getState, hold, lockNow, noteBackup, openSheet, removePin, restore, say, setPin, useStore, type Sheet } from '../store';
import { Button, Card, LinkButton, Notice, Options, RowButton, Txt } from '../ui/base';
import { Group, Input } from '../ui/Field';
import { Panel } from '../ui/Panel';
import { PinPad } from '../ui/PinPad';

/* ---------- kilit ---------- */
export function LockSheet({ back }: { back?: Sheet }) {
  const lock = useStore((s) => s.lock);
  const on = hasPin(lock);
  const [body, setBody] = useState(false);
  useEffect(() => { void canUseBody().then(setBody); }, []);
  const here: Sheet = { kind: 'lock', back };
  const flipBody = async () => {
    if (lock.bio) return changeLock({ bio: false });
    if (await hold(askBody)) changeLock({ bio: true });
  };
  return (
    <Panel title="Uygulama kilidi" back={back} footer={<Button title="Tamam" onPress={() => openSheet(back ?? null)} id="tamam" />}>
      <Card>
        <RowButton first title="Şifreyle kilitle" sub={on ? 'Uygulama açılırken 4 haneli şifre sorar.' : '4 haneli bir şifre belirlersin.'} on={on} onPress={() => openSheet({ kind: 'pin', step: on ? 'off' : 'new', back: here })} id="kilit-ac" />
        {on && <RowButton title="Şifreyi değiştir" onPress={() => openSheet({ kind: 'pin', step: 'change', back: here })} id="kilit-degistir" />}
        {on && body && <RowButton title="Parmak izi ya da yüzle aç" sub="Şifren her zaman yedekte kalır." on={lock.bio} onPress={() => void flipBody()} id="kilit-parmak" />}
        <RowButton title="Son uygulamalarda ekranı gizle" sub="Uygulamalar arasında gezerken içerik görünmez, ekran görüntüsü de alınamaz." on={lock.perde} onPress={() => changeLock({ perde: !lock.perde })} id="kilit-perde" />
      </Card>
      {on && (
        <Group title="Uygulamadan çıkınca ne zaman kilitlensin?">
          <Options id="kilit-sure" label="Ne zaman kilitlensin" radio options={DELAYS} on={(v) => v === lock.sure} onPress={(sure) => changeLock({ sure: sure as 0 })} />
        </Group>
      )}
      {on && <Button kind="soft" title="Şimdi kilitle" onPress={() => { openSheet(null); lockNow(); }} id="kilit-simdi" />}
      <Txt mut size={15}>Şifre yalnız bu telefonda durur. Unutursan kimse sana yenisini gönderemez, bu yüzden ara sıra yedek al. Kilit, telefonunun kilidinin yerine geçmez.</Txt>
    </Panel>
  );
}
export function PinSheet({ step, back }: { step: 'new' | 'off' | 'change'; back?: Sheet }) {
  /** `change` önce eskisini sorar. */
  const [asking, setAsking] = useState<'old' | 'one' | 'two'>(step === 'new' ? 'one' : 'old');
  const [first, setFirst] = useState('');
  const [error, setError] = useState('');
  const lock = useStore((s) => s.lock);
  const [, again] = useState(0);
  const wait = asking === 'old' ? waitLeft(lock, Date.now()) : 0;
  useEffect(() => {
    if (!wait) return;
    const id = setTimeout(() => again((x) => x + 1), 1000);
    return () => clearTimeout(id);
  });
  const full = async (pin: string) => {
    setError('');
    if (asking === 'old') {
      if (!(await checkPin(pin))) return setError('Şifre yanlış, tekrar dene.');
      if (step === 'off') return removePin();
      return setAsking('one');
    }
    if (asking === 'one') { setFirst(pin); return setAsking('two'); }
    if (pin === first) return setPin(pin);
    setFirst('');
    setAsking('one');
    setError('İki şifre aynı değildi, baştan dene.');
  };
  const title = asking === 'two' ? 'Şifreyi bir kez daha gir' : asking === 'one' ? '4 haneli bir şifre seç' : step === 'off' ? 'Kapatmak için şifreni gir' : 'Şimdiki şifreni gir';
  return (
    <Panel title={title} back={back ?? undefined}>
      <Txt center accessibilityLiveRegion="polite" style={{ minHeight: 24 }}>{wait ? `Çok fazla yanlış deneme. ${waitText(wait)} sonra yeniden dene.` : error}</Txt>
      <PinPad key={asking} onFull={full} disabled={wait > 0} />
    </Panel>
  );
}

/* ---------- yedek ---------- */
const fileName = () => `nar-yedek-${iso(getState().today)}.json`;
/** Yedek şifresinin yazıldığı kutu. */
export function Secret({ value, onChange, label, id }: { value: string; onChange: (x: string) => void; label: string; id: string }) {
  return (
    <Group title={label}>
      <Input value={value} onChangeText={onChange} secureTextEntry autoCapitalize="none" autoComplete="off" importantForAutofill="no" maxLength={64} accessibilityLabel={label} testID={id} />
    </Group>
  );
}
export function BackupSheet({ back }: { back?: Sheet }) {
  const today = useStore((s) => s.today);
  const backedUp = useStore((s) => s.backedUp);
  const [locked, setLocked] = useState(canSeal);
  const [one, setOne] = useState('');
  const [two, setTwo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (busy) return;
    if (locked && one.trim().length < SECRET_MIN) return setError(`Şifre en az ${SECRET_MIN} karakter olsun.`);
    if (locked && one !== two) return setError('İki şifre aynı değil.');
    setBusy(true);
    try {
      const plain = encodeBackup(getState().data, getState().today);
      const text = locked ? wrap(await seal(plain, one)) : plain;
      if (await hold(() => saveFile(fileName(), text))) {
        noteBackup();
        setOne('');
        setTwo('');
        say(locked ? 'Şifreli yedek kaydedildi' : 'Yedek kaydedildi');
      }
    } catch {
      setError('Dosya kaydedilemedi. Başka bir klasör seçip yeniden dene.');
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try {
      await Clipboard.setStringAsync(encodeBackup(getState().data, getState().today));
      say('Kopyalandı. Bir yere yapıştırıp sakla.');
    } catch {
      say('Kopyalanamadı, yedeği dosyaya almayı dene');
    }
  };
  return (
    <Panel title="Yedek al" sub="Her şey yalnız bu telefonda durur. Uygulama internete bağlanmaz." back={back} dirty={!!one}>
      <Txt>Uygulamayı silersen ya da telefon değiştirirsen kayıtların gider. Ara sıra yedek alıp dosyayı telefonun dışında da sakla. Google Drive yüklüyse açılan ekranda onu da seçebilirsin.</Txt>
      {canSeal && <Card><RowButton first title="Yedeği şifrele" sub="Dosyayı şifreyi bilmeyen açamaz." on={locked} onPress={() => { setLocked(!locked); setError(''); }} id="yedek-sifreli" /></Card>}
      {locked ? (
        <>
          <Secret value={one} onChange={(x) => { setOne(x); setError(''); }} label="Yedeğin şifresi" id="yedek-sifre" />
          <Secret value={two} onChange={(x) => { setTwo(x); setError(''); }} label="Bir kez daha" id="yedek-sifre2" />
          <Txt mut size={15}>Bu şifre hiçbir yerde saklanmaz. Unutursan yedek açılamaz.</Txt>
        </>
      ) : <Notice>Şifresiz dosyayı eline geçiren herkes kayıtlarını okuyabilir.</Notice>}
      {!!error && <Txt w={600} accessibilityLiveRegion="polite">{error}</Txt>}
      <Button title={busy ? 'Hazırlanıyor' : 'Dosyaya kaydet'} onPress={() => void save()} id="yedek-kaydet" />
      <Txt size={15} mut center>{backedUp === null ? 'Henüz yedek almadın' : `Son yedek: ${backedUp === today ? 'bugün' : fmtFull(backedUp)}`}</Txt>
      {!locked && <LinkButton title="Metin olarak kopyala" onPress={() => void copy()} id="yedek-kopyala" style={{ alignSelf: 'center' }} />}
    </Panel>
  );
}
const WRONG = 'Bu dosya Nar yedeği gibi görünmüyor.';
export function RestoreSheet({ back }: { back?: Sheet }) {
  const T = useStore((s) => s.today);
  const full = useStore((s) => s.data.plan.basladi && !s.demo);
  const [found, setFound] = useState<Data | null>(null);
  const [sealed, setSealed] = useState<Sealed | null>(null);
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const read = (text: string) => {
    setError('');
    setFound(null);
    setSealed(null);
    const s = unwrap(text);
    if (s) return setSealed(s);
    try {
      setFound(decodeBackup(text, T));
    } catch {
      setError(WRONG);
    }
  };
  const file = async () => {
    try {
      const text = await hold(openFile);
      if (text !== null) read(text);
    } catch {
      setError('Dosya açılamadı, yeniden dene.');
    }
  };
  const paste = async () => read(await Clipboard.getStringAsync().catch(() => ''));
  const open = async () => {
    if (!sealed || busy) return;
    setBusy(true);
    const text = await unseal(sealed, secret).catch(() => null);
    setBusy(false);
    if (text === null) return setError('Şifre yanlış ya da dosya bozuk.');
    read(text);
  };
  const days = found ? Object.keys(found.log).map(Number).sort((a, b) => a - b) : [];
  return (
    <Panel title="Yedekten geri yükle" back={back}>
      {!found && !sealed && (
        <>
          <Txt>Daha önce kaydettiğin yedek dosyasını seç.</Txt>
          <Button title="Dosya seç" onPress={() => void file()} id="yedek-sec" />
          <LinkButton title="Kopyaladığım metinden yükle" onPress={() => void paste()} id="yedek-yapistir" style={{ alignSelf: 'center' }} />
        </>
      )}
      {sealed && !found && (
        <>
          <Txt>Bu yedek şifreli. Alırken yazdığın şifreyi gir.</Txt>
          <Secret value={secret} onChange={(x) => { setSecret(x); setError(''); }} label="Yedeğin şifresi" id="yedek-ac-sifre" />
          <Button title={busy ? 'Açılıyor' : 'Aç'} onPress={() => void open()} id="yedek-ac" />
        </>
      )}
      {!!error && <Notice>{error}</Notice>}
      {found && (
        <>
          <Txt w={600}>{days.length ? `${days.length} günlük kayıt bulundu, ${fmtFull(days[0]!)} ile ${fmtFull(days.at(-1)!)} arası.` : 'Yedekte gün kaydı yok, ayarların var.'}</Txt>
          {full && <Notice>Şu anki kayıtlarının yerine geçer.</Notice>}
          <Button title="Geri yükle" onPress={() => restore(found)} id="yedek-yukle" />
          <LinkButton title="Vazgeç" onPress={() => openSheet(back ?? null)} id="vazgec" style={{ alignSelf: 'center' }} />
        </>
      )}
    </Panel>
  );
}
export function EraseSheet({ back }: { back?: Sheet }) {
  return (
    <Panel title="Her şey silinsin mi?" back={back}>
      <Txt>Bütün kayıtların, listelerin, ayarların ve şifren bu telefondan silinir. Geri alınamaz.</Txt>
      <Txt mut>Daha önce kaydettiğin yedek dosyaları kaldığı yerde durur.</Txt>
      <Button kind="soft" title="Vazgeç" onPress={() => openSheet(back ?? null)} id="vazgec" />
      <Button kind="danger" title="Her şeyi sil" onPress={eraseAll} id="sil-evet" />
    </Panel>
  );
}

/* ---------- doktor özeti ---------- */
export function DoctorSheet() {
  const calc = useStore((s) => s.calc);
  const name = useStore((s) => s.data.plan.ayar.ad);
  const r = doctorReport(calc);
  const copy = async () => {
    const ok = await Clipboard.setStringAsync(reportText(r)).catch(() => false);
    say(ok ? 'Özet kopyalandı' : 'Kopyalanamadı');
  };
  const send = () => hold(() => Share.share({ message: reportText(r) })).catch(() => say('Paylaşma ekranı açılamadı'));
  const pdf = () => hold(() => printPage(reportHtml(r, name))).catch(() => undefined);
  return (
    <Panel title="Doktor için özet" sub="Yalnız sayılar ve tarihler var, notların eklenmez.">
      {r.sections.length ? r.sections.map((s) => (
        <View key={s.title} style={{ gap: 6 }}>
          <Txt w={600} accessibilityRole="header">{s.title}</Txt>
          {s.rows.map(([a, b], i) => (
            <View key={`${a}-${i}`} accessible style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14 }}>
              <Txt size={16} mut style={{ flex: 1 }}>{a}</Txt>
              <Txt size={16} style={{ flexShrink: 1, textAlign: 'right' }}>{b}</Txt>
            </View>
          ))}
        </View>
      )) : <Txt>Özet için henüz kayıt yok.</Txt>}
      <Txt mut size={15}>{r.end}</Txt>
      {!!r.sections.length && (
        <>
          <Button title="PDF olarak kaydet ya da yazdır" onPress={() => void pdf()} id="ozet-pdf" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Button kind="soft" title="Kopyala" onPress={() => void copy()} id="ozet-kopyala" /></View>
            <View style={{ flex: 1 }}><Button kind="soft" title="Paylaş" onPress={() => void send()} id="ozet-paylas" /></View>
          </View>
        </>
      )}
    </Panel>
  );
}
export function AboutSheet({ back }: { back?: Sheet }) {
  return (
    <Panel title="Verilerin ve kaynaklar" back={back} footer={<Button title="Tamam" onPress={() => openSheet(back ?? null)} id="tamam" />}>
      <Txt w={600}>Kayıtların bu telefondan çıkmaz.</Txt>
      <Txt>Uygulamanın internet izni yok, hesap açmaz, reklam ya da ölçüm içermez. Android’in kendi bulut yedeği de kapalı. Kayıtların yalnız sen yedek alır, otomatik yedeği açar ya da özet paylaşırsan uygulamanın dışına çıkar.</Txt>
      <Txt w={600}>Tahminler tıbbi tavsiye değildir.</Txt>
      <Txt>Regl, evre ve doğurganlık tahminleri kendi geçmişinin ortalamasından hesaplanır. Korunma yöntemi olarak kullanılamaz ve teşhis koymaz.</Txt>
      <Txt w={600}>Hamilelik bilgilerinin kaynağı</Txt>
      <Txt>Kontroller ve uyarı işaretleri: Sağlık Bakanlığı Doğum Öncesi Bakım Yönetim Rehberi (2018). Haftalık gelişim: Better Health Victoria. Bebeğin hareketleri: NHS.</Txt>
      <Txt w={600}>Rehber yazılarının kaynağı</Txt>
      <Txt>Döngü, kanama, ağrı, PMS, akıntı ve doğurganlık: NHS’in ilgili sayfaları (nhs.uk). Her yazının kaynağı kendi sonunda yazar.</Txt>
      <Txt mut size={15}>Nar, sürüm {app.expo.version}</Txt>
    </Panel>
  );
}
