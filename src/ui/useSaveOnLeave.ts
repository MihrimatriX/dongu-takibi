import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { getState } from '../store';

/** Yazı alanı kapanınca ya da uygulamadan çıkılınca, klavye kapatılmamış olsa bile yazılanı kaydeder. */
export function useSaveOnLeave(save: () => void) {
  const last = useRef(save);
  last.current = save;
  useEffect(() => {
    const { demo } = getState();
    /* Örnek kayıtlara yazılan, örnek kapanırken gerçek kayda geçmesin. */
    const leave = () => { if (getState().demo === demo) last.current(); };
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') leave(); });
    return () => { sub.remove(); leave(); };
  }, []);
}
