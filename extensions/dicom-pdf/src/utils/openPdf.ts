import { getDocument, GlobalWorkerOptions, version } from 'pdfjs-dist/legacy/build/pdf.mjs';

export function openPdf(data: Uint8Array) {
  const base = (process.env.PUBLIC_URL || '/').replace(/\/?$/, '/');
  const assets = new URL(`${base}pdfjs-${version}/`, window.location.origin);
  if (assets.origin !== window.location.origin) {
    throw new Error('PDF.js assets must be served from the viewer origin');
  }

  GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', assets).href;
  return getDocument({
    data,
    cMapUrl: new URL('cmaps/', assets).href,
    standardFontDataUrl: new URL('standard_fonts/', assets).href,
    iccUrl: new URL('iccs/', assets).href,
    wasmUrl: new URL('wasm/', assets).href,
    // Use the parser worker and draw into the bounded viewport canvas.
    disableWorkerRendering: true,
    canvasMaxAreaInBytes: 16 * 1024 * 1024,
    // The viewer displays static pages. PDF actions and XFA are not run.
    enableXfa: false,
  });
}
