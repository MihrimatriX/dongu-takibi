import { View } from 'react-native';
import { growthAt, LONGEST } from '../core/pregnancy';
import { decimal } from '../core/text';
import { Bar } from './charts';
import { Txt } from './base';

export function Growth({ week }: { week: number }) {
  const { info, cm } = growthAt(week);
  if (!info) return <Txt>Haftalar son reglin ilk gününden sayılır. Bebeğin gelişimiyle ilgili bilgiler 6. haftada başlıyor.</Txt>;
  return (
    <View style={{ gap: 10 }}>
      <Txt>{info.text}</Txt>
      {!!cm && (
        <View style={{ gap: 6 }} accessible accessibilityLabel={`Boyu yaklaşık ${decimal(cm)} santimetre`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={16}>Boyu</Txt>
            <Txt size={16} mut>yaklaşık {decimal(cm)} cm</Txt>
          </View>
          <Bar rate={Math.max(2, (cm / LONGEST) * 100)} />
        </View>
      )}
      <Txt mut size={15}>{info.week === week ? '' : `En yakın bilgi ${info.week}. haftadan. `}Her bebek kendi hızında büyür. Kaynak: Better Health Victoria.</Txt>
    </View>
  );
}
