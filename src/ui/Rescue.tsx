import { Component, type ReactNode } from 'react';
import { Appearance, Pressable, Text, View } from 'react-native';
import { openSheet, setView } from '../store';
import { themeOf } from './palette';

/**
 * Bir ekran çizilemezse uygulama kapanmasın diye son durak. Kayıtlar ekranlardan bağımsız durur.
 * Hata temada ya da ortak parçalarda da olabileceği için burada hiçbiri kullanılmaz.
 */
export class Rescue extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch(error: unknown) {
    console.error('Ekran çizilemedi', error);
  }
  retry = () => {
    openSheet(null);
    setView('bugun');
    this.setState({ failed: false });
  };
  render() {
    if (!this.state.failed) return this.props.children;
    const t = themeOf('gul', Appearance.getColorScheme() === 'dark');
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 32, gap: 16, backgroundColor: t.bg }}>
        <Text accessibilityRole="header" style={{ fontSize: 23, fontWeight: '600', color: t.ink }}>Bu ekran açılamadı.</Text>
        <Text style={{ fontSize: 17, lineHeight: 25, color: t.ink }}>Kayıtların telefonda duruyor, silinmedi. Bugün ekranından devam edebilirsin.</Text>
        <Pressable testID="kurtar" accessibilityRole="button" onPress={this.retry} style={{ minHeight: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', backgroundColor: t.acc }}>
          <Text style={{ fontSize: 17, fontWeight: '600', color: t.on }}>Bugün ekranına dön</Text>
        </Pressable>
      </View>
    );
  }
}
