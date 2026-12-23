import type { LoadedDocument } from './loadDisplayableDocument';

export async function getPdfForDownload(
  getDocument: (options: { refresh: boolean; signal: AbortSignal }) => Promise<LoadedDocument>,
  signal: AbortSignal
) {
  const result = await getDocument({ refresh: true, signal });
  if (!result.ok) {
    throw new Error('PDF is unavailable');
  }
  if (result.strategy !== 'canvas') {
    result.revoke();
    throw new Error('PDF is unavailable');
  }

  signal.throwIfAborted();
  return result.data;
}
