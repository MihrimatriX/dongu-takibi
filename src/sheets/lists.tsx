import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { ANALYSIS_PARTS, CARDS, LIMIT, ONLY_CYCLE, ONLY_PREGNANT, TODAY_PARTS } from '../core/lists';
import { fmtTime } from '../core/date';
import type { ListName, Med, Tracker } from '../core/types';
import { edit, getState, lost, openSheet, setSettings, useStore, type Sheet } from '../store';
import { Button, Card, Head, IconButton, line, LinkButton, Notice, Options, RowButton, Txt } from '../ui/base';
import { AddRow } from '../ui/Chips';
import { Group, Input } from '../ui/Field';
import { Panel } from '../ui/Panel';
import { PickerField } from '../ui/PickerField';
import { useTheme } from '../ui/theme';
import { askPermission, Blocked, PhoneLimits } from './reminders';

const done = (back?: Sheet) => <Button title="Tamam" onPress={() => openSheet(back ?? null)} id="tamam" />;

const LISTS: Record<ListName, string> = { bel: 'Belirtiler', belG: 'Belirtiler', duy: 'Duygular', etk: 'Etkenler' };
function NameList({ list, title }: { list: ListName; title?: string }) {
  const t = useTheme();
  const names = useStore((s) => s.data.plan[list]);
  return (
    <View style={{ gap: 10 }}>
      {!!title && <Head>{title}</Head>}
      <AddRow id={`liste-${list}`} placeholder="Kendin ekle" label={`${LISTS[list]} için kendin ekle`} onAdd={(x) => (names.some((q) => A.same(q, x)) ? 'Bu zaten listende.' : edit((d) => A.addName(d, list, x)))} />
      <View>
        {names.map((x, i) => (
          <View key={x} style={[{ flexDirection: 'row', alignItems: 'center' }, line(t, !i)]}>
            <Txt style={{ flex: 1 }}>{x}</Txt>
            <IconButton name="kapat" label={`${x} seçeneğini kaldır`} onPress={() => edit((d) => A.removeName(d, list, x), { say: `${x} listeden kaldırıldı`, undo: true })} id={`kaldir-${list}-${i}`} />
          </View>
        ))}
      </View>
    </View>
  );
}
export function ListSheet({ list, back }: { list: ListName; back?: Sheet }) {
  const mood = list === 'duy' || list === 'etk';
  return (
    <Panel
      title={mood ? 'Duygu listen' : 'Belirti listen'} back={back} footer={done(back)}
      sub={mood ? 'Kaldırdığın seçeneğin eski kayıtları durur.' : 'Bir belirtiyi listeden kaldırınca eski kayıtların durur.'}
    >
      {mood ? <><NameList list="duy" title="Duygular" /><NameList list="etk" title="Etkenler" /></> : <NameList list={list} />}
    </Panel>
  );
}

function PartRow({ id, title, first, move, last }: { id: string; title: string; first: boolean; move?: (by: -1 | 1) => void; last?: boolean }) {
  const t = useTheme();
  const on = useStore((s) => !s.data.plan.ayar.kapali.includes(id));
  const flip = () => {
    const off = getState().data.plan.ayar.kapali;
    setSettings({ kapali: on ? [...off, id] : off.filter((x) => x !== id) });
  };
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, line(t, first)]}>
      <View style={{ flex: 1 }}><RowButton first title={title} on={on} onPress={flip} id={`parca-${id}`} /></View>
      {move && (
        <>
          <IconButton name="yukari" label={`${title}, yukarı taşı`} disabled={first} onPress={() => move(-1)} id={`yukari-${id}`} />
          <IconButton name="asagi" label={`${title}, aşağı taşı`} disabled={last} onPress={() => move(1)} id={`asagi-${id}`} />
        </>
      )}
    </View>
  );
}
/** Bugün ve Analiz'de görünenler; Bugün'ün kartları sıralanır da. */
export function PartsSheet({ of, back }: { of: 'bugun' | 'analiz'; back?: Sheet }) {
  const order = useStore((s) => s.data.plan.ayar.sira);
  const pregnant = useStore((s) => !!s.data.plan.geb);
  const wrong = pregnant ? ONLY_CYCLE : ONLY_PREGNANT;
  const fits = (id: string) => !wrong.includes(id);
  const shown = order.filter(fits);
  const swap = (id: string, by: -1 | 1) => {
    /* Şu an görünmeyen kartların sırası da korunur; komşu, görünen listedeki komşudur. */
    const other = shown[shown.indexOf(id) + by];
    if (!other) return;
    setSettings({ sira: order.map((x) => (x === id ? other : x === other ? id : x)) });
  };
  const nameOf = new Map<string, string>(CARDS);
  return (
    <Panel title={of === 'bugun' ? 'Bugün’de görünenler' : 'Analiz’de görünenler'} sub="Kapattığın parça gizlenir, kayıtların silinmez." back={back} footer={done(back)}>
      {of === 'bugun' ? (
        <>
          <Head size={18}>Kartlar ve sıraları</Head>
          <Card>{shown.map((k, i) => <PartRow key={k} id={k} title={nameOf.get(k) ?? k} first={!i} last={i === shown.length - 1} move={(by) => swap(k, by)} />)}</Card>
          <Head size={18}>Sorular ve parçalar</Head>
          <Card>{TODAY_PARTS.filter((x) => fits(x[0])).map(([k, title], i) => <PartRow key={k} id={k} title={title} first={!i} />)}</Card>
        </>
      ) : <Card>{ANALYSIS_PARTS.map(([k, title], i) => <PartRow key={k} id={k} title={title} first={!i} />)}</Card>}
    </Panel>
  );
}

/* ---------- ilaç ve vitaminler ---------- */
export function MedsSheet({ back }: { back?: Sheet }) {
  const list = useStore((s) => s.data.plan.ilac);
  const here: Sheet = { kind: 'meds', back };
  return (
    <Panel title="İlaç ve vitaminler" sub="Bugün ekranında işaretlersin, istersen saatinde hatırlatırım." back={back}>
      {!!list.length && <Card>{list.map((m, i) => <RowButton key={m.id} first={!i} title={m.ad} sub={`Saat ${fmtTime(m.saat)}${m.hat ? ', hatırlatma açık' : ''}`} onPress={() => openSheet({ kind: 'med', id: m.id, back: here })} id={`ilac-duzenle-${i}`} />)}</Card>}
      {list.length < LIMIT.meds
        ? <Button title={list.length ? 'Bir tane daha ekle' : 'Ekle'} onPress={() => openSheet({ kind: 'med', back: here })} id="ilac-ekle" />
        : <Txt mut>En çok {LIMIT.meds} tane eklenebiliyor.</Txt>}
      <Txt mut size={15}>Yalnız hatırlatır ve işaretini tutar. Doz ya da kullanım önerisi vermez.</Txt>
    </Panel>
  );
}
export function MedSheet({ id, back }: { id?: string; back?: Sheet }) {
  const old = useStore((s) => s.data.plan.ilac.find((m) => m.id === id));
  const [x, setX] = useState<Med>(() => old ?? { id: A.newId(), ad: '', saat: 9 * 60, hat: false });
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);
  const start = old ?? { ad: '', saat: 9 * 60, hat: false };
  const dirty = x.ad !== start.ad || x.saat !== start.saat || x.hat !== start.hat;
  const flip = async () => {
    if (x.hat) return setX({ ...x, hat: false });
    const answer = await askPermission();
    setBlocked(answer === 'blocked');
    if (answer === 'ok') setX((q) => ({ ...q, hat: true }));
  };
  const save = () => {
    const ad = x.ad.trim();
    if (!ad) return setError('Önce bir ad yaz.');
    edit((d) => A.saveMed(d, { ...x, ad }), { say: 'Kaydedildi', sheet: back ?? null });
  };
  return (
    <Panel title={old ? old.ad : 'İlaç ya da vitamin'} back={back} dirty={dirty} onLose={lost} footer={<Button title="Kaydet" onPress={save} id="ilac-kaydet" />}>
      <Group title="Adı">
        <Input value={x.ad} onChangeText={(ad) => { setX({ ...x, ad }); setError(''); }} placeholder="Örneğin D vitamini" maxLength={LIMIT.label} accessibilityLabel="Adı" autoFocus={!old} testID="ilac-ad" />
      </Group>
      {!!error && <Txt w={600} size={15} accessibilityLiveRegion="polite">{error}</Txt>}
      <PickerField mode="time" label="Saat" value={x.saat} onChange={(saat) => setX({ ...x, saat })} />
      <Card><RowButton first title="Saatinde haber ver" sub="Aldığını işaretlediğin gün haber gelmez." on={x.hat} onPress={() => void flip()} id="ilac-hatirlat" /></Card>
      {blocked ? <Blocked onOk={() => setBlocked(false)} /> : <PhoneLimits on={x.hat} />}
      {old && <Remove title="Listeden kaldır" text="Günlere koyduğun “alındı” işaretleri de silinir." onPress={() => edit((d) => A.removeMed(d, old.id), { say: `${old.ad} kaldırıldı`, undo: true, sheet: back ?? null })} />}
    </Panel>
  );
}
/** İki adımlı kaldırma: önce ne olacağını söyler. */
function Remove({ title, text, onPress }: { title: string; text: string; onPress: () => void }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <LinkButton title={title} onPress={() => setSure(true)} id="kaldir" style={{ alignSelf: 'center' }} />;
  return (
    <View style={{ gap: 10 }}>
      <Notice>{text}</Notice>
      <Button kind="danger" title={title} onPress={onPress} id="kaldir-evet" />
    </View>
  );
}

/* ---------- kendi takipleri ---------- */
const IDEAS: Omit<Tracker, 'id'>[] = [{ ad: 'Yürüyüş', tur: 'var' }, { ad: 'Spor', tur: 'sayi', birim: 'dakika' }, { ad: 'Adım', tur: 'sayi', birim: 'adım' }, { ad: 'Kahve', tur: 'sayi', birim: 'fincan' }, { ad: 'Ovülasyon testi', tur: 'var' }, { ad: 'Ağrı kesici', tur: 'var' }];
export function TrackersSheet({ back }: { back?: Sheet }) {
  const list = useStore((s) => s.data.plan.takip);
  const here: Sheet = { kind: 'trackers', back };
  const ideas = IDEAS.filter((x) => !list.some((q) => A.same(q.ad, x.ad)));
  const room = list.length < LIMIT.trackers;
  return (
    <Panel title="Kendi takiplerin" sub="Uygulamada olmayan bir şeyi kendin ekle. Bugün’de işaretler, Analiz’de grafiğini görürsün." back={back}>
      {!!list.length && <Card>{list.map((x, i) => <RowButton key={x.id} first={!i} title={x.ad} sub={x.tur === 'var' ? 'Oldu ya da olmadı' : `Sayı${x.birim ? `, ${x.birim}` : ''}`} onPress={() => openSheet({ kind: 'tracker', id: x.id, back: here })} id={`takip-duzenle-${i}`} />)}</Card>}
      {room && !!ideas.length && (
        <Group title="Hazır öneriler">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ideas.map((x) => <Button key={x.ad} kind="soft" title={x.ad} onPress={() => edit((d) => A.saveTracker(d, { ...x, id: A.newId() }), { say: `${x.ad} eklendi` })} id={`oneri-${x.ad}`} />)}
          </View>
        </Group>
      )}
      {room ? <Button title="Kendi takibini oluştur" onPress={() => openSheet({ kind: 'tracker', back: here })} id="takip-ekle" /> : <Txt mut>En çok {LIMIT.trackers} takip eklenebiliyor.</Txt>}
    </Panel>
  );
}
export function TrackerSheet({ id, back }: { id?: string; back?: Sheet }) {
  const old = useStore((s) => s.data.plan.takip.find((x) => x.id === id));
  const list = useStore((s) => s.data.plan.takip);
  const [ad, setAd] = useState(old?.ad ?? '');
  const [tur, setTur] = useState<Tracker['tur']>(old?.tur ?? 'var');
  const [birim, setBirim] = useState(old?.birim ?? '');
  const [error, setError] = useState('');
  const dirty = ad !== (old?.ad ?? '') || birim !== (old?.birim ?? '') || (!old && tur !== 'var');
  const save = () => {
    const name = ad.trim();
    const unit = birim.trim();
    if (!name) return setError('Önce bir ad yaz.');
    if (list.some((x) => x.id !== old?.id && A.same(x.ad, name))) return setError('Bu adla bir takibin zaten var.');
    edit((d) => A.saveTracker(d, { id: old?.id ?? A.newId(), ad: name, tur, ...(tur === 'sayi' && unit ? { birim: unit } : {}) }), { say: 'Kaydedildi', sheet: back ?? null });
  };
  return (
    <Panel title={old ? old.ad : 'Yeni takip'} back={back} dirty={dirty} onLose={lost} footer={<Button title="Kaydet" onPress={save} id="takip-kaydet" />}>
      <Group title="Adı">
        <Input value={ad} onChangeText={(x) => { setAd(x); setError(''); }} placeholder="Örneğin kahve" maxLength={LIMIT.label} accessibilityLabel="Adı" autoFocus={!old} testID="takip-ad" />
      </Group>
      {!!error && <Txt w={600} size={15} accessibilityLiveRegion="polite">{error}</Txt>}
      {/* Türü değişirse eski kayıtların anlamı bozulur. */}
      {!old && (
        <Group title="Nasıl kaydedilsin?">
          <Options id="takip-tur" label="Nasıl kaydedilsin" radio options={[['var', 'Oldu ya da olmadı'], ['sayi', 'Sayı olarak']] as const} on={(v) => v === tur} onPress={setTur} />
        </Group>
      )}
      {tur === 'sayi' && (
        <Group title="Birimi (istersen)">
          <Input value={birim} onChangeText={setBirim} placeholder="bardak, saat, °C" maxLength={LIMIT.unit} accessibilityLabel="Birimi" testID="takip-birim" />
        </Group>
      )}
      {old && <Remove title="Takibi kaldır" text="Bu takibin bütün kayıtları da silinir." onPress={() => edit((d) => A.removeTracker(d, old.id), { say: `${old.ad} kaldırıldı`, undo: true, sheet: back ?? null })} />}
    </Panel>
  );
}
