import * as Print from 'expo-print';

/** Telefonun kendi yazdırma ekranı; oradan PDF olarak da kaydedilir. */
export const printPage = (html: string) => Print.printAsync({ html });
