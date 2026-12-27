import { Platform } from 'react-native';

type Widget = typeof import('../widget');
let widget: Widget | null = null;

/** Widget yalnız Android'de ve kurulu uygulamada vardır; Expo Go'da sessizce atlanır. */
export function startWidget(sync: () => Promise<void>) {
  if (Platform.OS !== 'android') return;
  try {
    widget = require('../widget') as Widget;
    widget.register(sync);
  } catch {
    widget = null;
  }
}
export const hasWidgets = () => !!widget;
/** Widget'ları gösteren ve ekleten pencere; widget yoksa null. */
export const gallery = () => widget?.Gallery ?? null;
export const refreshWidget = () => {
  try {
    widget?.refresh();
  } catch {
    widget = null;
  }
};
