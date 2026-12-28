import { memo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { narXml } from '../core/logo';
import { useTheme } from './theme';

/** Uygulamanın simgesi, kişinin seçtiği renkte. */
export const Logo = memo(function Logo({ size = 64 }: { size?: number }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.26, backgroundColor: t.acc, alignItems: 'center', justifyContent: 'center' }} accessible={false} importantForAccessibility="no-hide-descendants">
      <SvgXml width={size * 0.72} height={size * 0.72} xml={narXml(t.on, t.acc, t.mid)} />
    </View>
  );
});
