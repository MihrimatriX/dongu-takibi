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
