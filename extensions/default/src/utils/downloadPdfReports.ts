import { utils } from '@ohif/core';

export type GetPdfForDownload = (signal: AbortSignal) => Promise<Uint8Array>;

export type DownloadableDisplaySet = AppTypes.DisplaySet & {
  SOPInstanceUID?: string;
  excludeFromThumbnailBrowser?: boolean;
  getPdfForDownload?: GetPdfForDownload;
};

export function getStudyPdfReports(displaySets: DownloadableDisplaySet[], studyUID: string) {
  const reports = new Map<string, GetPdfForDownload>();
  for (const displaySet of displaySets) {
    if (
      displaySet.StudyInstanceUID === studyUID &&
      !displaySet.excludeFromThumbnailBrowser &&
      !displaySet.unsupported &&
      displaySet.getPdfForDownload
    ) {
      reports.set(
        displaySet.SOPInstanceUID || displaySet.displaySetInstanceUID,
        displaySet.getPdfForDownload
      );
    }
  }
  return Array.from(reports.values());
}

export async function downloadPdfReports(reports: GetPdfForDownload[], signal: AbortSignal) {
  if (!reports.length) {
    return;
  }

  if (reports.length === 1) {
    const data = await reports[0](signal);
    signal.throwIfAborted();
    saveDownload(new Blob([data], { type: 'application/pdf' }), 'report.pdf');
    return;
  }

  const { zipSync } = await import('fflate');
  const files: Record<string, Uint8Array> = {};
  for (const [index, getPdf] of reports.entries()) {
    signal.throwIfAborted();
    files[`report-${index + 1}.pdf`] = await getPdf(signal);
  }
  signal.throwIfAborted();
  const zip = zipSync(files, { level: 0 });
  saveDownload(new Blob([zip], { type: 'application/zip' }), 'reports.zip');
}

function saveDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  try {
    utils.downloadUrl(url, { filename });
  } finally {
    // Let the browser consume the URL before releasing the bytes.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
