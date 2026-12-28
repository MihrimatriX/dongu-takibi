import { useState } from 'react';
import { View } from 'react-native';
import { ARTICLES, GUIDE_GROUPS, searchGuide, type Article } from '../core/guide';
import { openSheet, useStore } from '../store';
import { Badge, Card, Head, Icon, IconButton, line, Tap, Txt } from '../ui/base';
import { ChartCard } from '../ui/charts';
import { Input } from '../ui/Field';
import { useTheme } from '../ui/theme';
import { TipRow } from '../ui/Tips';

export function ArticleRow({ a, first, onPress }: { a: Article; first?: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Tap onPress={onPress} label={`${a.title}. ${a.lead}`} hint="Yazıyı açar" id={`yazi-${a.id}`} style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 12, padding: 14 }, line(t, first)]}>
      <Badge name={a.icon} size={44} />
      <View style={{ flex: 1 }}>
        <Txt w={600} line={22}>{a.title}</Txt>
        <Txt size={15} line={20} mut>{a.lead}</Txt>
      </View>
      <Icon name="sag" size={20} color={t.mut} />
    </Tap>
  );
}
/** Uygulamanın içindeki kısa yazılar; internet gerekmez. */
export function Guide() {
  const t = useTheme();
  const pregnant = useStore((s) => !!s.data.plan.geb);
  const [q, setQ] = useState('');
  const found = searchGuide(q);
  /* Hamilelikte o öbek öne gelir. */
  const groups = pregnant ? [...GUIDE_GROUPS].sort((a, b) => Number(b[0] === 'hamile') - Number(a[0] === 'hamile')) : GUIDE_GROUPS;
  const open = (id: string) => openSheet({ kind: 'article', id });
  return (
    <>
      <View style={{ gap: 4 }}>
        <Txt size={32} line={38} w={700} accessibilityRole="header">Rehber</Txt>
        <Txt mut>Kısa, sade ve kaynaklı. İnternet gerekmez.</Txt>
      </View>
      <View style={{ justifyContent: 'center' }}>
        <Input value={q} onChangeText={setQ} placeholder="Ara: ağrı, akıntı, gecikme" accessibilityLabel="Rehberde ara" returnKeyType="search" testID="rehber-ara" style={{ paddingLeft: 48, paddingRight: 52, borderRadius: 26, borderColor: t.fill, backgroundColor: t.fill }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 16 }}><Icon name="ara" size={21} color={t.mut} /></View>
        {!!q && <IconButton name="kapat" size={18} label="Aramayı temizle" onPress={() => setQ('')} id="rehber-temizle" style={{ position: 'absolute', right: 2 }} />}
      </View>
      {q.trim() ? (
        found.length ? <Card>{found.map((a, i) => <ArticleRow key={a.id} a={a} first={!i} onPress={() => open(a.id)} />)}</Card>
          : <ChartCard title="Bir şey bulunamadı" text="Başka bir sözle dene, örneğin “kanama” ya da “uyku”." />
      ) : (
        <>
          <TipRow title="Senin için, bugün" />
          {groups.map(([id, title]) => (
            <View key={id} style={{ gap: 10 }}>
              <Head style={{ paddingLeft: 4 }}>{title}</Head>
              <Card>{ARTICLES.filter((a) => a.group === id).map((a, i) => <ArticleRow key={a.id} a={a} first={!i} onPress={() => open(a.id)} />)}</Card>
            </View>
          ))}
          <Txt mut size={15}>Yazılar genel bilgidir, tıbbi tavsiye değildir. Kaynakları her yazının sonunda durur.</Txt>
        </>
      )}
    </>
  );
}
