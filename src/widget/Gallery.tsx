import { Platform, View } from 'react-native';
import { requestPinWidget, WidgetPreview } from 'react-native-android-widget';
import { say, setSettings, useStore } from '../store';
import { Button, Card, RowButton, Txt } from '../ui/base';
import { Panel } from '../ui/Panel';
import { useTheme } from '../ui/theme';
import { draw, NAMES, type Name } from './draw';

const ABOUT: Record<Name, { title: string; text: string; width: number; height: number }> = {
  Halka: { title: 'Halka', text: 'Kaç gün kaldığını tek bakışta gösterir.', width: 156, height: 156 },
  Hafta: { title: 'Yedi gün', text: 'Bugünden sonraki yedi gün.', width: 300, height: 104 },
  Ay: { title: 'Ay takvimi', text: 'Bu ay işaretlediğin ve beklenen günler.', width: 300, height: 250 },
  Ilac: { title: 'Günün hatırlatmaları', text: 'İlaç ve vitaminlerin. Düğmesinden işaretlersin.', width: 260, height: 160 },
  Duygu: { title: 'Bugün nasılsın?', text: 'Beş yüzden birine dokun, bugüne yazılır.', width: 300, height: 104 },
};
const HOW = 'Ana ekranında boş bir yere uzun bas, Widget’lar içinden Döngü takibi’ni seç.';

/** Hazır widget'lar, kişinin kendi kaydıyla. */
export function Gallery() {
  const t = useTheme();
  const calc = useStore((s) => s.calc);
  const hidden = calc.data.plan.ayar.wgizli;
  const pin = async (name: Name) => {
    const asked = (Platform.Version as number) >= 26 && (await requestPinWidget({ widgetName: name }).catch(() => false));
    if (!asked) say(HOW);
  };
  return (
    <Panel title="Ana ekran widget’ları" sub="Uygulamayı açmadan gör ve işaretle.">
      <Card><RowButton first title="Konuyu yazma" sub="Açıkken regl, hamilelik ya da ilaç adı yazmaz. Yalnızca sayılar, günler ve bugün seçtiğin yüz görünür." on={hidden} onPress={() => setSettings({ wgizli: !hidden })} id="widget-gizli" /></Card>
      {NAMES.map((name) => {
        const { title, text, width, height } = ABOUT[name];
        return (
          <View key={name} style={{ gap: 10 }}>
            <View>
              <Txt w={600}>{title}</Txt>
              <Txt size={15} mut>{text}</Txt>
            </View>
            <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={{ alignItems: 'center', backgroundColor: t.fill, borderRadius: 18, paddingVertical: 16 }}>
              <WidgetPreview width={width} height={height} renderWidget={(size) => draw(name, calc, t, size)} />
            </View>
            <Button title="Ana ekrana ekle" kind="soft" label={`${title} widget’ını ana ekrana ekle`} onPress={() => void pin(name)} id={`widget-ekle-${name}`} />
          </View>
        );
      })}
      <Txt size={15} mut>{HOW} Kaldırmak için widget’a uzun bas.</Txt>
    </Panel>
  );
}
