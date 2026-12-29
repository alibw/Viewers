import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useViewportElementRegistration } from '@ohif/core';
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';
import type { DocumentLoadFailureReason, LoadedDocument } from '../utils/loadDisplayableDocument';
import PdfPages from './PdfPages';
import './OHIFCornerstonePdfViewport.css';

const FAILURE_MESSAGE_KEYS: Record<DocumentLoadFailureReason, string> = {
  'unsupported-type': 'This document type cannot be displayed',
  'signature-mismatch': 'Document content does not match its declared type',
  'retrieve-failed': 'Unable to retrieve this document',
  aborted: 'Loading document...',
};
const loadPdfRenderer = () => import('../utils/openPdf');

type IframeDocument = Extract<LoadedDocument, { strategy: 'iframe' }>;
type GetDocument = (options: { signal: AbortSignal }) => Promise<LoadedDocument>;
type DocumentState =
  | { kind: 'pdf'; pdf: PDFDocumentProxy }
  | { kind: 'iframe'; document: IframeDocument }
  | { kind: 'failed'; message: string };

type OHIFCornerstonePdfViewportProps = {
  displaySets: (AppTypes.DisplaySet & { getDocument: GetDocument })[];
  viewportId?: string;
};

function OHIFCornerstonePdfViewport({
  displaySets,
  viewportId = 'pdf-viewport',
}: OHIFCornerstonePdfViewportProps) {
  const { register, unregister } = useViewportElementRegistration(viewportId);
  const displaySet = displaySets[0];

  return (
    <div
      className="ohif-document-viewport bg-primary-black text-foreground"
      ref={element => {
        if (element) {
          register(element);
          return unregister;
        }
      }}
      data-viewport-id={viewportId}
    >
      {displaySet && (
        <ViewportDocument
          key={displaySet.displaySetInstanceUID}
          getDocument={displaySet.getDocument}
          label={displaySet.label}
        />
      )}
    </div>
  );
}

function ViewportDocument({
  getDocument,
  label,
}: {
  getDocument: GetDocument;
  label?: string;
}) {
  const { t } = useTranslation('EncapsulatedDocument');
  const [state, setState] = useState<DocumentState | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let revokeUrl: (() => void) | undefined;
    let pdfTask: PDFDocumentLoadingTask | undefined;

    async function load() {
      const result = await getDocument({ signal });
      if (signal.aborted) {
        if (result.ok === true && result.strategy === 'iframe') {
          result.revoke();
        }
        return;
      }
      if (result.ok === false) {
        setState({ kind: 'failed', message: FAILURE_MESSAGE_KEYS[result.reason] });
        return;
      }
      if (result.strategy === 'iframe') {
        revokeUrl = result.revoke;
        setState({ kind: 'iframe', document: result });
        return;
      }

      const { openPdf } = await loadPdfRenderer();
      if (signal.aborted) {
        return;
      }
      pdfTask = openPdf(result.data);
      const pdf = await pdfTask.promise;
      if (!signal.aborted) {
        setState({ kind: 'pdf', pdf });
      }
    }

    void load().catch(() => {
      if (!signal.aborted) {
        void pdfTask?.destroy().catch(() => undefined);
        pdfTask = undefined;
        setState({ kind: 'failed', message: 'Unable to open this PDF' });
      }
    });
    return () => {
      controller.abort();
      revokeUrl?.();
      void pdfTask?.destroy().catch(() => undefined);
    };
  }, [getDocument]);

  if (state?.kind === 'pdf') {
    return (
      <PdfPages
        pdf={state.pdf}
        label={label || t('Encapsulated document')}
      />
    );
  }

  if (state?.kind === 'iframe') {
    return (
      <SandboxedDocument
        document={state.document}
        label={label || t('Encapsulated document')}
      />
    );
  }

  return (
    <div
      className="flex h-full w-full items-center justify-center p-2 text-center"
      role={state?.kind === 'failed' ? 'alert' : 'status'}
    >
      {t(state?.kind === 'failed' ? state.message : 'Loading document...')}
    </div>
  );
}

function SandboxedDocument({
  document: { url, documentType },
  label,
}: {
  document: IframeDocument;
  label: string;
}) {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const startDrag = () => setDragging(true);
    const endDrag = () => setDragging(false);
    document.body.addEventListener('drag', startDrag);
    document.body.addEventListener('dragend', endDrag);
    return () => {
      document.body.removeEventListener('drag', startDrag);
      document.body.removeEventListener('dragend', endDrag);
    };
  }, []);

  return (
    <iframe
      src={url}
      title={label}
      className={dragging ? 'pointer-events-none h-full w-full border-0' : 'h-full w-full border-0'}
      sandbox={documentType.sandbox ?? ''}
      referrerPolicy="no-referrer"
      allow=""
    />
  );
}

export default OHIFCornerstonePdfViewport;
