import { SOPClassHandlerId } from './id';
import { utils } from '@ohif/core';
import { normalizeDocumentMimeType } from './utils/displayableDocumentTypes';
import { loadDisplayableDocument } from './utils/loadDisplayableDocument';
import { getPdfForDownload } from './utils/downloadPdf';

const SOP_CLASS_UIDS = {
  ENCAPSULATED_PDF: '1.2.840.10008.5.1.4.1.1.104.1',
};

const sopClassUids = Object.values(SOP_CLASS_UIDS);

const pdfThumbnail = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 112">' +
    '<path fill="#d71920" d="M22 6h37l23 23v67a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10V16A10 10 0 0 1 22 6Z"/>' +
    '<path fill="#ff999d" d="M59 6v17a6 6 0 0 0 6 6h17Z"/>' +
    '<text x="47" y="78" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">PDF</text>' +
    '</svg>'
)}`;

const getDisplaySetsFromSeries = instances => {
  const seenSopInstanceUIDs = new Set();
  const displaySets = [];
  for (const instance of instances) {
    const { Modality, SOPInstanceUID } = instance;
    if (SOPInstanceUID && seenSopInstanceUIDs.has(SOPInstanceUID)) {
      continue;
    }
    if (SOPInstanceUID) {
      seenSopInstanceUIDs.add(SOPInstanceUID);
    }
    const { DocumentTitle, MIMETypeOfEncapsulatedDocument } = instance;
    const SeriesDescription = DocumentTitle?.trim() || instance.SeriesDescription?.trim() || 'PDF';
    const { SeriesNumber, SeriesInstanceUID, StudyInstanceUID, SOPClassUID } = instance;
    // The date/time of a display set is the date/time of the instance it shows,
    // chosen from all the attributes that instance carries.
    const { SeriesDate, SeriesTime } = utils.getLatestInstanceDateTime(instance);
    // The declared type is only a claim. It is resolved against the displayable
    // type allowlist, and the payload is re-wrapped in a Blob of the canonical
    // type, so the instance cannot steer how the browser parses the document.
    const mimeType = normalizeDocumentMimeType(MIMETypeOfEncapsulatedDocument) || 'application/pdf';

    const documentParams = {
      instance,
      tag: 'EncapsulatedDocument',
      mimeType,
    };
    const getDocument = options => loadDisplayableDocument(documentParams, options);
    const value = instance.EncapsulatedDocument;
    const hasDocument = Boolean(
      value?.InlineBinary ||
        (Array.isArray(value) && value.length) ||
        value?.Value ||
        typeof value?.retrieveDocument === 'function' ||
        typeof value?.retrieveBulkData === 'function'
    );

    const displaySet = {
      //plugin: id,
      Modality,
      displaySetInstanceUID: utils.guid(),
      SeriesDescription,
      SeriesNumber,
      SeriesDate,
      SeriesTime,
      SOPInstanceUID,
      SeriesInstanceUID,
      StudyInstanceUID,
      SOPClassHandlerId,
      SOPClassUID,
      referencedImages: null,
      measurements: null,
      getDocument,
      getPdfForDownload:
        mimeType === 'application/pdf' && hasDocument
          ? signal => getPdfForDownload(getDocument, signal)
          : undefined,
      mimeType,
      instances: [instance],
      thumbnailSrc: pdfThumbnail,
      isDerivedDisplaySet: true,
      isLoaded: false,
      sopClassUids,
      numImageFrames: 0,
      numInstances: 1,
      instance,
      supportsWindowLevel: true,
      label: SeriesDescription,
    };
    displaySets.push(displaySet);
  }
  return displaySets;
};

export default function getSopClassHandlerModule() {
  return [
    {
      name: 'dicom-pdf',
      sopClassUids,
      getDisplaySetsFromSeries,
    },
  ];
}
