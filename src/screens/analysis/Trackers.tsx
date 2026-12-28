import { View } from 'react-native';
import { trackerReport, type TrackerReport } from '../../core/analysis';
import { fmtDay } from '../../core/date';
import { decimal } from '../../core/text';
import { openSheet, useStore } from '../../store';
import { Button, Txt } from '../../ui/base';
import { ChartCard, hidden } from '../../ui/charts';
import { useTheme } from '../../ui/theme';

const H = 74;
export function Card30({ r }: { r: TrackerReport }) {
  const t = useTheme();
  const yes = r.t.tur === 'var';
  const values = r.days.flatMap((x) => (x.v === undefined ? [] : [x.v]));
  const max = Math.max(...values);
  const min = Math.min(...values);
  /* Dar aralıkta gezen değerlerde (bazal ısı gibi) taban sıfır olursa fark görünmez. */
  const close = !yes && min > 0 && (max - min) / max < 0.25;
  const floor = close ? min - Math.max((max - min) * 0.4, max * 0.002) : 0;
  const unit = r.t.birim ? ` ${r.t.birim}` : '';
  const was = r.before === null ? '' : yes ? ` Önceki 30 günde ${decimal(r.before, 0)}.` : ` Önceki 30 günün ortalaması ${decimal(r.before)}${unit}.`;
  const text = yes ? `Son 30 günde ${r.count} gün.${was}` : r.count === 1 ? `Tek kayıt, ${decimal(max, 2)}${unit}.${was}` : `Ortalama ${decimal(r.avg)}${unit}, ${r.count} kayıt.${was}`;
  return (
    <ChartCard title={r.t.ad} text={text} small>
      <View {...hidden} style={{ gap: 4 }}>
        {close && max > min && <Txt size={14} mut>En yüksek {decimal(max, 2)}, en düşük {decimal(min, 2)}{unit}</Txt>}
        <View style={{ height: yes ? 18 : H, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
          {r.days.map((x) => {
            const share = x.v === undefined || max === floor ? 1 : (x.v - floor) / (max - floor);
            if (yes) return <View key={x.n} style={{ flex: 1, height: 18, borderRadius: 4, backgroundColor: x.v ? t.acc : t.fill }} />;
            return <View key={x.n} style={{ flex: 1, height: x.v === undefined ? 3 : Math.max(4, share * H), borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: x.v === undefined ? t.fill : t.acc }} />;
          })}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={14} mut>{fmtDay(r.days[0]!.n)}</Txt>
          <Txt size={14} mut>Bugün</Txt>
        </View>
      </View>
    </ChartCard>
  );
}
export function TrackerAnalysis() {
  const log = useStore((s) => s.data.log);
  const list = useStore((s) => s.data.plan.takip);
  const T = useStore((s) => s.today);
  return (
    <>
      {list.map((k) => {
        const r = trackerReport(log, k, T);
        return r ? <Card30 key={k.id} r={r} /> : <ChartCard key={k.id} title={k.ad} text="Son 30 günde kayıt yok." small />;
      })}
      <Button kind="soft" title={list.length ? 'Takiplerini düzenle' : 'Kendi takibini ekle'} onPress={() => openSheet({ kind: 'trackers' })} id="takip-duzenle" />
    </>
  );
}
