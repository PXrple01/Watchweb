// The portable page brings all files of this folder with it. Everywhere else they lie here.
export const part = name => globalThis.window?.kassettoAssets?.['soundtrack/'+name] ?? new URL(name,import.meta.url).href
