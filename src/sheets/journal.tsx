import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { fmtFull, fmtWeekday } from '../core/date';
import { journalOf, type Entry } from '../core/insight';
import { openSheet, useStore, type Sheet } from '../store';
import { Button, Face, Icon, line, Tap, Txt } from '../ui/base';
import { DateBadge } from '../ui/charts';
import { Input } from '../ui/Field';
import { Panel } from '../ui/Panel';
import { useTheme } from '../ui/theme';

const PAGE = 30;
export function EntryRow({ x, first, onPress }: { x: Entry; first: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Tap onPress={onPress} label={`${fmtFull(x.n)} ${fmtWeekday(x.n)}. ${x.text}. ${x.g.n ?? ''}`} hint="Bu günü açar" id={`kayit-${x.n}`} style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 12, paddingVertical: 10 }, line(t, first)]}>
      <DateBadge n={x.n} />
      <View style={{ flex: 1, gap: 2 }}>
        {!!x.text && <Txt size={16} line={22} numberOfLines={3}>{x.text}</Txt>}
        {!!x.g.n && <Txt size={15} line={21} mut numberOfLines={3}>“{x.g.n}”</Txt>}
      </View>
      {x.g.m ? <Face m={x.g.m} size={30} /> : <Icon name="sag" size={20} color={t.mut} />}
    </Tap>
  );
}
/** Bütün günler, yeniden eskiye; notlarda ve işaretlerde aranır. */
export function JournalSheet({ back, q: start = '' }: { back?: Sheet; q?: string }) {
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const [q, setQ] = useState(start);
  const [most, setMost] = useState(PAGE);
  const list = useMemo(() => journalOf(log, T, q), [log, T, q]);
  const shown = list.slice(0, most);
  return (
    <Panel title="Günlük" sub={q.trim() ? `${list.length} gün bulundu` : `${list.length} günlük kayıt`} back={back}>
      <Input value={q} onChangeText={(x) => { setQ(x); setMost(PAGE); }} placeholder="Ara: kramp, uyku, notlarından bir söz" accessibilityLabel="Günlükte ara" returnKeyType="search" testID="gunluk-ara" />
      {shown.length ? (
        <View>
          {shown.map((x, i) => (
            <View key={x.n}>
              {(!i || fmtFull(shown[i - 1]!.n).split(' ').slice(1).join(' ') !== fmtFull(x.n).split(' ').slice(1).join(' ')) && <Txt w={600} mut size={15} style={{ paddingTop: i ? 14 : 0 }} accessibilityRole="header">{fmtFull(x.n).split(' ').slice(1).join(' ')}</Txt>}
              <EntryRow x={x} first onPress={() => openSheet({ kind: 'day', n: x.n, back: { kind: 'journal', q, back } })} />
            </View>
          ))}
        </View>
      ) : <Txt mut>{q.trim() ? 'Bu sözün geçtiği bir gün yok.' : 'Henüz kayıt yok. Bugün ekranından başlayabilirsin.'}</Txt>}
      {list.length > most && <Button kind="soft" title="Daha eskileri göster" onPress={() => setMost(most + PAGE)} id="gunluk-daha" />}
    </Panel>
  );
}
