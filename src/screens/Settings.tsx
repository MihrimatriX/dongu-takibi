import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { fmtDay, fmtFull } from '../core/date';
import { COLORS, LIMIT, MODES } from '../core/lists';
import { hasPin } from '../core/lock';
import { canSeal } from '../platform/cipher';
import { hasWidgets } from '../platform/widget';
import { autoText } from '../sheets/auto';
import { lockNow, openSheet, setSettings, useStore } from '../store';
import { Card, Icon, Options, RowButton, Tap, TIGHT, Txt } from '../ui/base';
import { Group, Input } from '../ui/Field';
import { themeOf, type Theme } from '../ui/palette';
import { useTheme } from '../ui/theme';
import { useSaveOnLeave } from '../ui/useSaveOnLeave';

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ gap: 8 }}>
    <Txt size={16} w={600} mut accessibilityRole="header" style={{ paddingLeft: 4 }}>{title}</Txt>
    {children}
  </View>
);
function Colors() {
  const t = useTheme();
  const now = useStore((s) => s.data.plan.ayar.renk);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Uygulamanın rengi" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {COLORS.map(([id, name]) => {
        const c = themeOf(id, t.dark);
        const on = id === now;
        return (
          <Tap key={id} id={`renk-${id}`} role="radio" state={{ checked: on }} label={name} onPress={() => setSettings({ renk: id })} style={{ width: '31%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 14, borderWidth: 2, borderColor: on ? t.acc : t.fill, backgroundColor: t.fill }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.acc, alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="tik" size={20} color={c.on} />}</View>
            <Txt size={15} w={on ? 600 : 400}>{name}</Txt>
          </Tap>
        );
      })}
    </View>
  );
}
const Mini = ({ c }: { c: Theme }) => (
  <View style={{ flex: 1, backgroundColor: c.bg, padding: 7, gap: 5 }}>
    <View style={{ height: 26, borderRadius: 7, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: c.acc }} />
    </View>
    <View style={{ height: 5, width: '70%', borderRadius: 3, backgroundColor: c.mut }} />
    <View style={{ height: 5, width: '45%', borderRadius: 3, backgroundColor: c.ring }} />
  </View>
);
/** Aydınlık, karanlık ya da telefonun ayarı; her biri küçük bir ekranla, seçilen renkte. */
function Modes() {
  const t = useTheme();
  const { renk, tema } = useStore((s) => s.data.plan.ayar);
  return (
    <>
      <View accessibilityRole="radiogroup" accessibilityLabel="Tema" style={{ flexDirection: 'row', gap: 8 }}>
        {MODES.map(([id, name]) => {
          const on = id === tema;
          return (
            <Tap key={id} id={`tema-${id || 'oto'}`} role="radio" state={{ checked: on }} label={`${name} tema`} onPress={() => setSettings({ tema: id })} style={{ flex: 1, gap: 8, padding: 7, borderRadius: 16, borderWidth: 2, borderColor: on ? t.acc : t.fill, backgroundColor: t.fill }}>
              <View style={{ flexDirection: 'row', borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: t.line }}>
                {id !== 'koyu' && <Mini c={themeOf(renk, false)} />}
                {id !== 'acik' && <Mini c={themeOf(renk, true)} />}
              </View>
              <Txt size={15} w={on ? 600 : 400} center maxFontSizeMultiplier={TIGHT}>{name}</Txt>
            </Tap>
          );
        })}
      </View>
      {!tema && <Txt mut size={15}>Otomatik, telefonunun ayarını izler.</Txt>}
    </>
  );
}
function NameBox() {
  const saved = useStore((s) => s.data.plan.ayar.ad);
  const [text, setText] = useState<string | null>(null);
  const save = () => {
    if (text === null) return;
    setText(null);
    if (text.trim() !== saved) setSettings({ ad: text.trim() });
  };
  useSaveOnLeave(save);
  return (
    <Group title="Adın (istersen)">
      <Input value={text ?? saved} onChangeText={setText} onBlur={save} onSubmitEditing={save} maxLength={LIMIT.name} placeholder="Bugün ekranında selamlar" accessibilityLabel="Adın" returnKeyType="done" testID="ad" />
    </Group>
  );
}

export function Settings() {
  const plan = useStore((s) => s.data.plan);
  const demo = useStore((s) => s.demo);
  const pin = useStore((s) => hasPin(s.lock));
  const today = useStore((s) => s.today);
  const backedUp = useStore((s) => s.backedUp);
  const auto = useStore((s) => s.auto);
  const basis = useStore(({ calc: { cycle: { next } } }) => (!next || next.guess ? 'varsayim' : next.rough ? 'kaba' : 'kendi'));
  const s = plan.ayar;
  const g = plan.geb;
  const reminders = [!g && s.regl && 'regl', !g && s.uyari && 'ön uyarı', g && s.ran && 'randevu', s.ruh && 'akşam sorusu', plan.ilac.some((m) => m.hat) && 'ilaç'].filter((x) => !!x).join(', ');
  return (
    <>
      <Txt size={32} line={38} w={700} accessibilityRole="header">Ayarlar</Txt>
      <Part title="Takip">
        <Card pad>
          <Options
            id="takip-ne" label="Ne takip ediliyor" radio options={[['dongu', 'Döngü'], ['geb', 'Hamilelik']] as const} on={(v) => (v === 'geb') === !!g}
            onPress={(v) => { if ((v === 'geb') !== !!g) openSheet({ kind: g ? 'pregnancyEnd' : 'pregnancy' }); }}
          />
          {!g && <Txt mut size={15}>Hamilelik seçilince haftalar, kontroller ve randevular açılır, regl tahmini durur.</Txt>}
        </Card>
        {g ? (
          <Card>
            <RowButton icon="takvim" first title={`Tahmini doğum: ${fmtDay(g.dt)}`} sub="Tarihi değiştir" onPress={() => openSheet({ kind: 'pregnancy' })} id="ayar-dogum" />
            <RowButton icon="belge" title="Kontroller ve randevular" sub="Hangi haftada ne yapılır" onPress={() => openSheet({ kind: 'checkups' })} id="ayar-kontrol" />
            <RowButton icon="liste" title="Hazırlık listesi" sub="Doğumdan önce hazırlayacakların" onPress={() => openSheet({ kind: 'todos' })} id="ayar-liste" />
          </Card>
        ) : (
          <Card>
            <RowButton icon="dongu" first title="Döngü süresi" sub={basis === 'kendi' ? 'Kendi ortalaman kullanılıyor' : plan.tipik ? `Genelde ${plan.tipik} gün` : basis === 'kaba' ? 'İlk döngülerine göre, sen yazabilirsin' : '28 gün varsayılıyor, sen yazabilirsin'} onPress={() => openSheet({ kind: 'length' })} id="ayar-sure" />
            {!s.hormon && <RowButton icon="filiz" title="Doğurgan günleri göster" sub="Tahmindir, korunmak için kullanılmaz." on={s.dogurgan} onPress={() => setSettings({ dogurgan: !s.dogurgan })} id="ayar-dogurgan" />}
            <RowButton icon="kalkan" title="Hormonlu bir yöntem kullanıyorum" sub="Hap, iğne ve bant yumurtlamayı durdurabilir. Açıkken evre ve doğurgan gün gösterilmez." on={s.hormon} onPress={() => setSettings({ hormon: !s.hormon })} id="ayar-hormon" />
          </Card>
        )}
        <Card>
          <RowButton icon="hap" first title="İlaç ve vitaminler" sub={plan.ilac.map((m) => m.ad).join(', ') || 'Adı, saati ve hatırlatması'} onPress={() => openSheet({ kind: 'meds' })} id="ayar-ilac" />
          <RowButton icon="kalem" title="Kendi takiplerin" sub={plan.takip.map((x) => x.ad).join(', ') || 'Su, uyku ya da senin seçeceğin bir şey'} onPress={() => openSheet({ kind: 'trackers' })} id="ayar-takip" />
        </Card>
      </Part>
      <Part title="Sana göre">
        <Card pad>
          <Group title="Uygulamanın rengi"><Colors /></Group>
          <Group title="Tema"><Modes /></Group>
          <NameBox key={demo ? 'ornek' : 'kendi'} />
        </Card>
        <Card>
          <RowButton icon="bugun" first title="Bugün’de görünenler" sub="Kartları ve soruları sırala, gizle" onPress={() => openSheet({ kind: 'parts', of: 'bugun' })} id="ayar-bugun" />
          <RowButton icon="analiz" title="Analiz’de görünenler" sub="Hangi grafikler çıksın" onPress={() => openSheet({ kind: 'parts', of: 'analiz' })} id="ayar-analiz" />
          <RowButton icon="liste" title="Belirti listen" sub={`${plan[g ? 'belG' : 'bel'].length} seçenek`} onPress={() => openSheet({ kind: 'list', list: g ? 'belG' : 'bel' })} id="ayar-belirti" />
          <RowButton icon="yuz" title="Duygu listen" sub={`${plan.duy.length} duygu, ${plan.etk.length} etken`} onPress={() => openSheet({ kind: 'list', list: 'duy' })} id="ayar-duygu" />
          {hasWidgets() && <RowButton icon="kutular" title="Ana ekran widget’ları" sub="Beş çeşit, konu gizli başlar" onPress={() => openSheet({ kind: 'widgets' })} id="ayar-widget" />}
        </Card>
      </Part>
      {/* Örnek kayıtlara bakarken gerçek telefonu etkileyen ayarlar görünmez. */}
      {!demo && (
        <>
          <Part title="Hatırlatıcılar ve gizlilik">
            <Card>
              <RowButton icon="zil" first title="Hatırlatıcılar" sub={reminders ? `Açık: ${reminders}` : 'Hepsi kapalı'} onPress={() => openSheet({ kind: 'reminders' })} id="ayar-hatirlat" />
              <RowButton icon="kilit" title="Uygulama kilidi" sub={pin ? 'Şifre açık' : 'Şifre yok'} onPress={() => openSheet({ kind: 'lock' })} id="ayar-kilit" />
              {pin && <RowButton icon="kilit" title="Şimdi kilitle" onPress={lockNow} id="ayar-simdi" />}
            </Card>
          </Part>
          <Part title="Kayıtların">
            <Card>
              <RowButton icon="defter" first title="Günlük" sub="Bütün kayıtların ve arama" onPress={() => openSheet({ kind: 'journal' })} id="ayar-gunluk" />
              {canSeal && <RowButton icon="dongu" title="Otomatik yedek" sub={autoText(auto, today)} onPress={() => openSheet({ kind: 'auto' })} id="ayar-oto" />}
              <RowButton icon="indir" title="Yedek al" sub={backedUp === null ? 'Henüz yedek almadın' : `Son yedek: ${backedUp === today ? 'bugün' : fmtFull(backedUp)}`} onPress={() => openSheet({ kind: 'backup' })} id="ayar-yedek" />
              <RowButton icon="yukle" title="Yedekten geri yükle" sub="Dosyadan ya da kopyaladığın metinden" onPress={() => openSheet({ kind: 'restore' })} id="ayar-yukle" />
              <RowButton icon="belge" title="Doktor için özet" sub="PDF olarak kaydet ya da paylaş" onPress={() => openSheet({ kind: 'doctor' })} id="ayar-doktor" />
              <RowButton icon="bilgi" title="Verilerin ve kaynaklar" sub="Gizlilik ve bilgi kaynakları" onPress={() => openSheet({ kind: 'about' })} id="ayar-hakkinda" />
              <RowButton icon="cop" danger title="Tüm kayıtları sil" sub="Geri alınamaz" onPress={() => openSheet({ kind: 'erase' })} id="ayar-sil" />
            </Card>
          </Part>
        </>
      )}
    </>
  );
}
