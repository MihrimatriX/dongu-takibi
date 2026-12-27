import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useStore } from '../store';
import { isDark, themeOf, type Theme } from './palette';

const Ctx = createContext<Theme>(themeOf('gul', false));
export const useTheme = () => useContext(Ctx);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const color = useStore((s) => s.data.plan.ayar.renk);
  const mode = useStore((s) => s.data.plan.ayar.tema);
  const dark = isDark(mode, useColorScheme() === 'dark');
  const theme = useMemo(() => themeOf(color, dark), [color, dark]);
  return <Ctx.Provider value={theme}>{children}</Ctx.Provider>;
}
