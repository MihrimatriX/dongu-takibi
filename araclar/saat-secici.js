/*
 * Saat seçicinin üst satırı iki temada da koyudur, ama Android koyu temada oradaki rakamları siyah yazar.
 * @react-native-community/datetimepicker bu rengi ayarlatmadığı için burada açık renge çevrilir.
 */
const { mkdir, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { AndroidConfig, withAndroidStyles, withDangerousMod } = require('expo/config-plugins');

const RENK = `<?xml version="1.0" encoding="utf-8"?>
<selector xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:state_activated="true" android:color="#ffffff"/>
  <item android:color="#b3a6aa"/>
</selector>
`;
const { assignStylesValue } = AndroidConfig.Styles;

module.exports = function saatSecici(config) {
  config = withDangerousMod(config, ['android', async (c) => {
    const klasor = join(c.modRequest.platformProjectRoot, 'app/src/main/res/color');
    await mkdir(klasor, { recursive: true });
    await writeFile(join(klasor, 'saat_basligi.xml'), RENK);
    return c;
  }]);
  return withAndroidStyles(config, (c) => {
    c.modResults = assignStylesValue(c.modResults, {
      add: true, name: 'android:textColor', value: '@color/saat_basligi',
      parent: { name: 'SaatBasligi', parent: 'android:TextAppearance.Material' },
    });
    c.modResults = assignStylesValue(c.modResults, {
      add: true, name: 'android:headerTimeTextAppearance', value: '@style/SaatBasligi',
      parent: { name: 'TimePickerTheme', parent: 'android:Widget.Material.Light.TimePicker' },
    });
    return c;
  });
};
