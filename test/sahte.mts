import { registerHooks } from 'node:module';

/* Telefon parçalarının yerine bellekteki benzerlerini koyar. */
const FAKE: Record<string, string> = {
  './platform/storage': `
    const m = (globalThis.kutu ??= new Map());
    export const storage = { get: (k) => m.get(k) ?? null, set: (k, v) => { if (globalThis.dolu) throw new Error('dolu'); m.set(k, v); }, remove: (k) => void m.delete(k), keys: () => [...m.keys()], atomic: (f) => f() };`,
  './platform/guard': `
    import { createHash } from 'node:crypto';
    export const calls = []; let n = 0;
    export const newSalt = () => 'tuz' + ++n;
    export const digest = async (x) => createHash('sha256').update(x).digest('hex');
    export const canUseBody = async () => true; export const askBody = async () => true;
    export const setCurtain = async (on) => void calls.push(on);`,
};
registerHooks({
  resolve: (name, context, next) => (FAKE[name] ? { url: `sahte:${name}`, format: 'module', shortCircuit: true } : next(name, context)),
  load: (url, context, next) => (url.startsWith('sahte:') ? { format: 'module', source: FAKE[url.slice(6)]!, shortCircuit: true } : next(url, context)),
});
