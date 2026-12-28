import { View } from 'react-native';
import { openSheet, setTab, useStore, type State } from '../store';
import { Button, Segments, Txt } from '../ui/base';
import { CycleAnalysis } from './analysis/Cycle';
import { MoodAnalysis } from './analysis/Mood';
import { PregnancyAnalysis } from './analysis/Pregnancy';
import { BodyAnalysis } from './analysis/Insights';

export function Analysis() {
  const pregnant = useStore((s) => !!s.data.plan.geb);
  const cycle = useStore((s) => s.calc.cycle);
  const off = useStore((s) => s.data.plan.ayar.kapali);
  const wanted = useStore((s) => s.tab);
  const tabs: [State['tab'], string][] = [...(pregnant ? [['geb', 'Hafta'] as [State['tab'], string]] : []), ['dongu', 'Döngü'], ['duygu', 'Duygu'], ['takip', 'Beden']];
  const tab = tabs.some((x) => x[0] === wanted) ? wanted : tabs[0]![0];
  const show = (id: string) => !off.includes(id);
  return (
    <>
      <Txt size={32} line={38} w={700} accessibilityRole="header">Analiz</Txt>
      <Segments id="analiz" options={tabs.map(([value, title]) => ({ value, title }))} value={tab} onChange={(v) => setTab(v as State['tab'])} />
      <View key={tab} style={{ gap: 16 }}>
        {tab === 'geb' ? <PregnancyAnalysis /> : tab === 'dongu' ? <CycleAnalysis show={show} /> : tab === 'duygu' ? <MoodAnalysis show={show} /> : <BodyAnalysis show={show} c={cycle} />}
      </View>
      <Button kind="soft" title="Doktor için özet hazırla" onPress={() => openSheet({ kind: 'doctor' })} id="doktor" />
    </>
  );
}
