import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { fmtFull, fmtRange, fmtWeekday, fmtDay } from '../core/date';
import { LIMIT } from '../core/lists';
import { CHECKUPS, checkupRange, checkupText, DANGERS, startOf, TERM, trimester, weekOf } from '../core/pregnancy';
import type { Day } from '../core/types';
import * as touch from '../platform/touch';
import { syncNow } from '../background';
import { edit, openSheet, useStore, type Sheet } from '../store';
import { Button, Icon, IconButton, LinkButton, Notice, Options, Pill, Tap, Txt } from '../ui/base';
import { AddRow } from '../ui/Chips';
import { Group, Input } from '../ui/Field';
import { Growth } from '../ui/Growth';
import { Panel } from '../ui/Panel';
import { PickerField } from '../ui/PickerField';
import { useTheme } from '../ui/theme';
import { askPermission } from './reminders';

const Done = ({ back }: { back?: Sheet }) => <Button title="Tamam" onPress={() => openSheet(back ?? null)} id="tamam" />;

export function WeekSheet({ w }: { w: number }) {
  const g = useStore((s) => s.data.plan.geb);
  const T = useStore((s) => s.today);
  if (!g) return null;
  const from = startOf(g) + w * 7;
  const now = weekOf(g, T);
  const go = (to: number) => openSheet({ kind: 'week', w: to });
  const where = w === now ? 'Şu an buradasın' : w < now ? `${now - w} hafta önce` : `${w - now} hafta sonra`;
  const visits = CHECKUPS.flatMap((k, i) => (w >= k.from && w <= k.to ? [{ ...k, done: g.kont.includes(i) }] : []));
  const facts = [
    w >= 18 && w <= 20 && 'Ayrıntılı ultrason çoğu yerde bu haftalarda öneriliyor.',
    w >= 16 && w <= 23 && 'Bebeğin hareketleri genelde 16 ile 24. haftalar arasında ilk kez hissedilir.',
    w >= 37 && 'Doğum genelde 37 ile 42. haftalar arasında olur.',
  ].filter((x): x is string => !!x);
  return (
    <Panel title={`${w}. hafta`} sub={fmtRange(from, from + 6)} footer={<Done />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton name="sol" label="Önceki hafta" fill disabled={w <= 1} onPress={() => go(w - 1)} id="hafta-geri" />
        <Txt w={600} center style={{ flex: 1 }} accessibilityLiveRegion="polite">{where}, {trimester(w)}. trimester</Txt>
        <IconButton name="sag" label="Sonraki hafta" fill disabled={w >= 42} onPress={() => go(w + 1)} id="hafta-ileri" />
      </View>
      {w !== now && now >= 1 && now <= 42 && <LinkButton title="Bu haftaya dön" onPress={() => go(now)} id="hafta-simdi" style={{ alignSelf: 'center' }} />}
      <Growth week={w} />
      {visits.map((v) => (
        <View key={v.name}>
          <Txt w={600}>{v.name}</Txt>
          <Txt mut size={15}>{v.done ? 'Gidildi' : 'Sağlık Bakanlığı rehberine göre'}</Txt>
        </View>
      ))}
      {facts.map((x) => <Txt key={x}>{x}</Txt>)}
    </Panel>
  );
}
export function CheckupsSheet({ n, back }: { n?: Day; back?: Sheet }) {
  const t = useTheme();
  const g = useStore((s) => s.data.plan.geb);
  const T = useStore((s) => s.today);
  const [day, setDay] = useState(n ?? T + 7);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const ask = useStore((s) => s.data.plan.ayar.ran && !s.demo);
  if (!g) return null;
  const add = () => {
    const wrong = edit((d, now) => A.addVisit(d, { n: day, ad: name }, now));
    setError(wrong ?? '');
    if (wrong) return;
    setName('');
    touch.done();
    if (ask) void askPermission().then((answer) => { if (answer === 'ok') void syncNow(); });
  };
  return (
    <Panel title="Kontroller ve randevular" sub="Sağlık Bakanlığı’nın 2018 rehberi en az dört kontrol öneriyor. Doktorun başka bir takvim verdiyse onu izle." back={back} footer={<Done back={back} />}>
      <View>
        {CHECKUPS.map((k, i) => {
          const on = g.kont.includes(i);
          const late = !on && T > checkupRange(g, i)[1];
          return (
            <View key={k.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
              <View style={{ flex: 1 }}>
                <Txt w={600}>{k.name}</Txt>
                <Txt mut size={15}>{checkupText(g, i)}{late ? ', aralığı geçti' : ''}</Txt>
              </View>
              <Pill title={on ? 'Gidildi' : 'Gittim'} on={on} label={`${k.name}: ${on ? 'gidildi' : 'gidilmedi'}`} id={`kontrol-${i}`} onPress={() => { touch.tap(); edit((d) => A.toggleCheckup(d, i)); }} />
            </View>
          );
        })}
      </View>
      <Group title="Randevuların">
        {g.ran.length ? g.ran.map((r, i) => (
          <View key={`${r.n}-${r.ad}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt mut={r.n < T}>{r.ad}</Txt>
              <Txt mut size={15}>{fmtDay(r.n)} {fmtWeekday(r.n)}{r.n < T ? ', geçti' : ''}</Txt>
            </View>
            <IconButton name="sil" label={`${r.ad} randevusunu kaldır`} onPress={() => edit((d) => A.removeVisit(d, r), { say: 'Randevu kaldırıldı', undo: true })} id={`randevu-sil-${i}`} />
          </View>
        )) : <Txt mut>Henüz randevu eklemedin.</Txt>}
      </Group>
      <PickerField mode="date" label="Yeni randevu günü" value={day} onChange={setDay} min={T} max={T + 320} />
      <Group title="Randevunun adı">
        <Input value={name} onChangeText={setName} placeholder="Doktor randevusu" maxLength={LIMIT.visit} accessibilityLabel="Randevunun adı" onSubmitEditing={add} returnKeyType="done" testID="randevu-ad" />
      </Group>
      {!!error && <Txt w={600} size={15} accessibilityLiveRegion="polite">{error}</Txt>}
      <Button kind="soft" title="Randevuyu ekle" onPress={add} id="randevu-kaydet" />
      <Txt mut size={15}>{ask ? 'Bir gün önce ve randevu sabahı haber veririm.' : 'Randevu hatırlatması kapalı.'} Ayarlar’daki Hatırlatıcılar’dan değiştirebilirsin.</Txt>
    </Panel>
  );
}
export function DangersSheet() {
  return (
    <Panel title="Hemen aranacak durumlar" footer={<Done />}>
      <Notice>Bunlardan biri olursa bekleme, bir sağlık kuruluşuna başvur. Acilse 112’yi ara.</Notice>
      <View style={{ gap: 10 }}>
        {DANGERS.map((x) => (
          <View key={x} accessible style={{ flexDirection: 'row', gap: 10 }}>
            <Txt w={700}>•</Txt>
            <Txt style={{ flex: 1 }}>{x}</Txt>
          </View>
        ))}
      </View>
      <Txt>Bebeğin hareketleri için “şu kadar tekme yeter” diye bir sayı yok. Önemli olan alıştığın düzenin değişmesi.</Txt>
      <Txt mut size={15}>Kaynak: Sağlık Bakanlığı Doğum Öncesi Bakım Yönetim Rehberi (2018), hareketler için NHS. Listede olmayan bir şey seni endişelendiriyorsa yine ara.</Txt>
    </Panel>
  );
}
export function TodosSheet() {
  const t = useTheme();
  const g = useStore((s) => s.data.plan.geb);
  if (!g) return null;
  return (
    <Panel title="Hazırlık listesi" sub="Kendine göre ekleyip çıkarabilirsin." footer={<Done />}>
      <View>
        {g.liste.map((x, i) => (
          <View key={`${i}-${x.ad}`} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Tap id={`madde-${i}`} role="checkbox" state={{ checked: x.ok }} label={x.ad} onPress={() => { touch.tap(); edit((d) => A.toggleTodo(d, i)); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 12, minHeight: 50, paddingVertical: 6 }}>
              <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: x.ok ? t.acc : t.field, backgroundColor: x.ok ? t.acc : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {x.ok && <Icon name="tik" size={18} color={t.on} />}
              </View>
              <Txt mut={x.ok} style={{ flex: 1 }}>{x.ad}</Txt>
            </Tap>
            <IconButton name="sil" label={`${x.ad} maddesini kaldır`} onPress={() => edit((d) => A.removeTodo(d, i), { say: 'Madde kaldırıldı', undo: true })} id={`madde-sil-${i}`} />
          </View>
        ))}
      </View>
      <AddRow id="yeni-madde" placeholder="Yeni madde" label="Yeni madde" max={LIMIT.todo} onAdd={(x) => edit((d) => A.addTodo(d, x))} />
    </Panel>
  );
}
export function PregnancySheet({ back }: { back?: Sheet }) {
  const T = useStore((s) => s.today);
  const g = useStore((s) => s.data.plan.geb);
  const last = useStore((s) => s.calc.cycle.last?.start);
  const [kind, setKind] = useState<A.DateKind>(g ? 'dog' : 'sat');
  const [first, setFirst] = useState(g ? startOf(g) : last !== undefined && T - last <= 300 ? last : T - 35);
  const [due, setDue] = useState(g?.dt ?? T + 200);
  const [error, setError] = useState('');
  const dt = A.dueFrom(kind, kind === 'sat' ? first : due, T);
  const save = () => {
    if (typeof dt === 'string') return setError(dt);
    touch.done();
    const text = `${weekOf({ dt }, T)}. hafta, tahmini doğum ${fmtDay(dt)}`;
    edit((d) => A.openPregnancy(d, dt, T), { say: g ? `Yeni hesap: ${text}` : `Hamilelik takvimi açıldı: ${text}`, sheet: null, tab: 'geb', ...(g ? {} : { view: 'bugun' as const }) });
  };
  return (
    <Panel
      title={g ? 'Tahmini doğum tarihi' : 'Hamilelik takvimi'} back={back}
      sub={g ? 'Doktorun yeni bir tarih verdiyse buradan değiştir. Haftalar yeniden hesaplanır.' : 'Haftaları, kontrolleri ve randevuları gösterir. Açıkken regl tahmini ve evreler gizlenir, eski kayıtların durur.'}
      footer={<Button title={g ? 'Kaydet' : 'Takvimi başlat'} onPress={save} id="hamilelik-kaydet" />}
    >
      <Options id="tarih-turu" label="Neye göre" radio options={[['sat', 'Son reglime göre'], ['dog', 'Doktorun tarihine göre']] as const} on={(v) => v === kind} onPress={(v) => { setKind(v); setError(''); }} />
      {kind === 'sat' ? (
        <>
          <PickerField key="sat" mode="date" label="Son reglinin ilk günü" value={first} onChange={(n) => { setFirst(n); setError(''); }} min={T - 300} max={T} />
          <Txt mut size={15}>Tahmini doğum, bu günden {TERM} gün sonrasıdır. Döngün 28 günden uzun ya da kısaysa ultrasondaki tarih daha doğru olur.</Txt>
        </>
      ) : (
        <>
          <PickerField key="dog" mode="date" label="Doktorun verdiği tahmini doğum tarihi" value={due} onChange={(n) => { setDue(n); setError(''); }} min={T - 20} max={T + TERM} />
          <Txt mut size={15}>Erken haftalardaki ultrason tarihi, son regle göre yapılan hesaptan daha kesindir.</Txt>
        </>
      )}
      {typeof dt === 'number' && <Txt w={600}>{kind === 'sat' ? `Tahmini doğum: ${fmtFull(dt)}` : `Bugün ${weekOf({ dt }, T)}. hafta`}</Txt>}
      {!!error && <Txt w={600} accessibilityLiveRegion="polite">{error}</Txt>}
    </Panel>
  );
}
export function PregnancyEndSheet({ back }: { back?: Sheet }) {
  const T = useStore((s) => s.today);
  const g = useStore((s) => s.data.plan.geb);
  const past = useStore((s) => s.data.plan.gebs.at(-1));
  const [end, setEnd] = useState(g ? A.endGuess(g, T) : past?.son ?? T);
  const shown = g ?? past;
  if (!shown) return null;
  const field = (
    <>
      <PickerField mode="date" label="Hangi gün bitti?" value={end} onChange={setEnd} min={A.endFrom(shown, T)} max={T} />
      <Txt mut size={15}>Bu günden sonra başlayan kanama regl sayılır. Doğumdan sonra haftalarca süren kanama regl değildir, onu not olarak yazabilirsin.</Txt>
    </>
  );
  if (!g)
    return (
      <Panel title="Takvimin bittiği gün" back={back} footer={<Button title="Kaydet" onPress={() => edit((d, now) => A.setEnd(d, now, end), { say: 'Kaydedildi', undo: true, sheet: null })} id="kaydet" />}>
        {field}
      </Panel>
    );
  return (
    <Panel title="Hamilelik takvimi kapansın mı?" back={back}>
      <Txt>Nedenini sormuyoruz. Kayıtların, notların ve randevuların durur. Regl tahmini, ilk reglini kaydettiğinde yeniden başlar ve bu dönem döngü ortalamana katılmaz.</Txt>
      {field}
      <Button title="Takvimi kapat" onPress={() => edit((d, now) => A.closePregnancy(d, now, end), { say: 'Hamilelik takvimi kapandı', undo: true, sheet: null, tab: 'dongu' })} id="hamilelik-kapat" />
      {T - g.ac <= A.CANCEL_DAYS && <Button kind="soft" title="Yanlışlıkla açtım, döngüye dön" onPress={() => edit((d) => A.cancelPregnancy(d), { say: 'Döngü takibine dönüldü', undo: true, sheet: null, tab: 'dongu' })} id="hamilelik-yanlis" />}
      <LinkButton title="Vazgeç" onPress={() => openSheet(back ?? null)} id="vazgec" style={{ alignSelf: 'center' }} />
    </Panel>
  );
}
