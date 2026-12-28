import { View } from 'react-native';
import { articleOf, GUIDE_GROUPS } from '../core/guide';
import { DANGERS } from '../core/pregnancy';
import { openSheet, useStore, type Sheet } from '../store';
import { ArticleRow } from '../screens/Guide';
import { Button, Card, Head, Notice, Txt } from '../ui/base';
import { Hormones } from '../ui/Hormones';
import { Panel } from '../ui/Panel';
import { useTheme } from '../ui/theme';

function Bullets({ list }: { list: readonly string[] }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      {list.map((x) => (
        <View key={x} accessible style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.acc, marginTop: 8 }} />
          <Txt style={{ flex: 1 }}>{x}</Txt>
        </View>
      ))}
    </View>
  );
}
export function ArticleSheet({ id, back }: { id: string; back?: Sheet }) {
  const calc = useStore((s) => s.calc);
  const a = articleOf(id);
  if (!a) return null;
  const spans = id === 'evreler' ? calc.phase()?.spans : undefined;
  const see = (a.see ?? []).flatMap((x) => articleOf(x) ?? []);
  return (
    <Panel title={a.title} sub={GUIDE_GROUPS.find((g) => g[0] === a.group)![1]} back={back} footer={<Button title="Tamam" onPress={() => openSheet(back ?? null)} id="tamam" />}>
      <Txt size={19} line={27} w={500}>{a.lead}</Txt>
      {id === 'evreler' && <Hormones spans={spans} T={spans ? calc.T : undefined} />}
      {!!a.note && <Notice>{a.note}</Notice>}
      {a.parts.map((p, i) => (
        <View key={i} style={{ gap: 8 }}>
          {!!p.h && <Head>{p.h}</Head>}
          {!!p.p && <Txt>{p.p}</Txt>}
          {p.list && <Bullets list={id === 'acil' ? DANGERS : p.list} />}
        </View>
      ))}
      {!!a.src && <Txt mut size={14}>Kaynak: {a.src.join('; ')}. Genel bilgidir, tıbbi tavsiye değildir.</Txt>}
      {!!see.length && (
        <View style={{ gap: 10 }}>
          <Head>Bunlara da bak</Head>
          <Card>{see.map((x, i) => <ArticleRow key={x.id} a={x} first={!i} onPress={() => openSheet({ kind: 'article', id: x.id, back: { kind: 'article', id, back } })} />)}</Card>
        </View>
      )}
    </Panel>
  );
}
