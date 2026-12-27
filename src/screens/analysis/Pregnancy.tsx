import { View } from 'react-native';
import { MOVE, nameOf } from '../../core/lists';
import { fmtDay, fmtRange, parts } from '../../core/date';
import { pregnancyReport } from '../../core/pregnancy';
import { openSheet, useStore } from '../../store';
import { Card, RowButton, Txt } from '../../ui/base';
import { ChartCard, hidden, Parts, RangeRows } from '../../ui/charts';
import { useTheme } from '../../ui/theme';
import { CountRows } from './Mood';

export function PregnancyAnalysis() {
  const t = useTheme();
  const data = useStore((s) => s.data);
  const T = useStore((s) => s.today);
  const g = data.plan.geb;
  if (!g) return null;
  const r = pregnancyReport(data, g, T);
  const wrote = r.moves.filter((x) => x.v).length;
  const done = g.liste.filter((x) => x.ok).length;
  return (
    <>
      <ChartCard title={`${r.tri}. trimesterdesin`}>
        <Parts parts={r.tris.map((x) => ({ size: x.to - x.from + 1, done: x.done }))} />
        <RangeRows rows={r.tris.map((x, i) => ({ name: x.name, range: fmtRange(x.from, x.to), now: i + 1 === r.tri }))} />
        <Txt mut size={15}>Sınırlar kaynaktan kaynağa bir hafta oynayabiliyor.</Txt>
      </ChartCard>
      {!!wrote && (
        <ChartCard title="Bebeğin hareketleri, son 14 gün">
          <View style={{ flexDirection: 'row', gap: 4 }} accessible accessibilityLabel={r.moves.filter((x) => x.v).map((x) => `${fmtDay(x.n)}: ${nameOf(MOVE, x.v!)}`).join('. ')}>
            {r.moves.map(({ n, v }, i) => (
              <View key={n} style={{ flex: 1, gap: 4 }}>
                <Txt size={12} line={16} mut center maxFontSizeMultiplier={1}>{i === 0 || i === 6 || i === 13 ? parts(n).d : ' '}</Txt>
                <View style={{ height: 28, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', borderColor: v ? t.acc : t.line, borderStyle: v === 'az' ? 'dashed' : 'solid', backgroundColor: v === 'her' ? t.acc : v === 'az' ? t.soft : 'transparent' }}>
                  {v === 'az' && <Txt size={15} line={18} w={700} c={t.acc} maxFontSizeMultiplier={1}>!</Txt>}
                </View>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 }} {...hidden}>
            {([['her', 'Her zamanki gibi'], ['az', 'Daha az ya da farklı']] as const).map(([k, title]) => (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <View style={{ width: 16, height: 16, borderRadius: 5, borderWidth: 1.5, borderColor: t.acc, borderStyle: k === 'az' ? 'dashed' : 'solid', backgroundColor: k === 'az' ? t.soft : t.acc }} />
                <Txt size={15} mut>{title}</Txt>
              </View>
            ))}
          </View>
          <Txt mut size={15}>Bu tablo her şeyin yolunda olduğunu göstermez. Bir değişiklik fark edersen beklemeden ara.</Txt>
        </ChartCard>
      )}
      {!!r.top.length && <ChartCard title="Bu dönemde en çok yazdıkların"><CountRows list={r.top} /></ChartCard>}
      <Card>
        <RowButton first title="Kontroller" sub={`4 kontrolün ${r.visited} tanesine gidildi`} onPress={() => openSheet({ kind: 'checkups' })} id="analiz-kontrol" />
        <RowButton title="Hazırlık listesi" sub={g.liste.length ? `${g.liste.length} maddeden ${done} tanesi tamam` : 'Liste boş'} onPress={() => openSheet({ kind: 'todos' })} id="analiz-liste" />
      </Card>
    </>
  );
}
