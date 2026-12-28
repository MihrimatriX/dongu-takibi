import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';
import { useStore } from '../store';
import { isDark, themeOf, type Theme } from './palette';

const Ctx = createContext<Theme>(themeOf('gul', false));
const Scale = createContext(1);
export const useTheme = () => useContext(Ctx);
/** Telefonun yazı boyutu ayarı. Her yazı ayrı ayrı dinlemesin diye bir kez burada okunur. */
export const useFontScale = () => useContext(Scale);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const color = useStore((s) => s.data.plan.ayar.renk);
  const mode = useStore((s) => s.data.plan.ayar.tema);
  const dark = isDark(mode, useColorScheme() === 'dark');
  const theme = useMemo(() => themeOf(color, dark), [color, dark]);
  return <Ctx.Provider value={theme}><Scale.Provider value={useWindowDimensions().fontScale}>{children}</Scale.Provider></Ctx.Provider>;
}
