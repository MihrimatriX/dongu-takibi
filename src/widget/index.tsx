import { registerWidgetTaskHandler, requestWidgetUpdate, type WidgetInfo, type WidgetTaskHandlerProps } from 'react-native-android-widget';
import { setAsk, toggleTaken } from '../core/actions';
import { MOOD } from '../core/lists';
import { editReal, realCalc, tick } from '../store';
import { both, NAMES, type Name } from './draw';

export { Gallery } from './Gallery';

const render = (info: WidgetInfo) => both(info.widgetName as Name, realCalc(), info);

/**
 * Uygulama kapalıyken de çalışır: widget eklenince, yarım saatte bir ve düğmesine dokununca.
 * Hatırlatmalar da burada yenilenir: işaretlenen ilaç susar, uygulama haftalarca açılmasa da sıradakiler kurulur.
 */
export const onWidget = (sync: () => Promise<void>) => async ({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }: WidgetTaskHandlerProps) => {
  if (widgetAction === 'WIDGET_DELETED') return;
  tick();
  if (widgetAction === 'WIDGET_CLICK') {
    const { plan } = realCalc().data;
    if (clickAction === 'ALDIM') {
      const id = String(clickActionData?.id);
      if (plan.ilac.some((m) => m.id === id)) editReal((d, T) => toggleTaken(d, T, id));
    }
    if (clickAction === 'DUYGU') {
      const m = MOOD.find(([x]) => x === Number(clickActionData?.m))?.[0];
      if (m && plan.basladi) editReal((d, T) => setAsk(d, T, 'm', m));
    }
  }
  renderWidget(render(widgetInfo));
  /* Bitmesi beklenir; görev bitince telefon uygulamayı kapatabilir. */
  if (widgetAction !== 'WIDGET_RESIZED') await sync();
};
export const register = (sync: () => Promise<void>) => registerWidgetTaskHandler(onWidget(sync));
export const refresh = () => {
  for (const widgetName of NAMES) void requestWidgetUpdate({ widgetName, renderWidget: render }).catch(() => undefined);
};
