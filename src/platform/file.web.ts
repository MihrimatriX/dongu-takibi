/** Yalnız geliştirme sırasında tarayıcıda denemek için. */
export async function saveFile(name: string, text: string): Promise<boolean> {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
  return true;
}
export const openFile = () =>
  new Promise<string | null>((done) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = () => void (input.files?.[0]?.text() ?? Promise.resolve(null)).then(done);
    input.oncancel = () => done(null);
    input.click();
  });

export type Folder = { uri: string; ad: string; telefonda: boolean };
export const pickFolder = async (): Promise<Folder | null> => ({ uri: 'web', ad: 'Documents/Nar', telefonda: true });
export const writeFolder = async (_uri: string, _name: string, _prefix: string, _keep: number, _text: string): Promise<void> => undefined;
export const dropFolder = (_uri: string) => undefined;
