import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist';

const MAX_CANVAS_PIXELS = 3_000_000;
const MAX_CANVAS_SIDE = 4096;
const MAX_PAGE_WIDTH = 1080;

export default function PdfPages({ pdf, label }: { pdf: PDFDocumentProxy; label: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = scroller.current;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const pageWidth = Math.min(width, MAX_PAGE_WIDTH);

  return (
    <div
      className="ohif-pdf-scroll"
      ref={scroller}
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      {pageWidth > 0 &&
        Array.from({ length: pdf.numPages }, (_, index) => (
          <PdfPage
            key={index + 1}
            pdf={pdf}
            pageNumber={index + 1}
            width={pageWidth}
          />
        ))}
    </div>
  );
}

function PdfPage({
  pdf,
  pageNumber,
  width,
}: {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  width: number;
}) {
  const surface = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(612 / 792);
  const [failed, setFailed] = useState(false);
  const { t } = useTranslation('EncapsulatedDocument');

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(surface.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) {
      return;
    }

    const element = surface.current;
    let cancelled = false;
    let page: PDFPageProxy | undefined;
    let canvas: HTMLCanvasElement | undefined;
    let renderTask: RenderTask | undefined;

    function releaseCanvas() {
      if (canvas) {
        canvas.remove();
        canvas.width = canvas.height = 0;
      }
    }

    async function renderPage() {
      page = await pdf.getPage(pageNumber);
      if (cancelled) {
        return;
      }
      const original = page.getViewport({ scale: 1 });
      if (!(original.width > 0 && original.height > 0)) {
        throw new Error('Invalid PDF page dimensions');
      }
      setAspectRatio(original.width / original.height);

      const viewport = page.getViewport({ scale: width / original.width });
      const scale = Math.min(
        window.devicePixelRatio || 1,
        2,
        MAX_CANVAS_SIDE / Math.max(viewport.width, viewport.height),
        Math.sqrt(MAX_CANVAS_PIXELS / viewport.width / viewport.height)
      );
      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width * scale));
      canvas.height = Math.max(1, Math.floor(viewport.height * scale));

      renderTask = page.render({
        canvas,
        viewport,
        transform: [canvas.width / viewport.width, 0, 0, canvas.height / viewport.height, 0, 0],
        background: '#fff',
      });
      await renderTask.promise;
      if (!cancelled) {
        element.append(canvas);
        setFailed(false);
      }
    }

    void renderPage()
      .catch(() => {
        if (!cancelled) {
          releaseCanvas();
          setFailed(true);
        }
      })
      .finally(() => page?.cleanup());
    return () => {
      cancelled = true;
      renderTask?.cancel();
      releaseCanvas();
    };
  }, [pdf, pageNumber, visible, width]);

  return (
    <div
      className="ohif-pdf-page"
      data-pdf-page={pageNumber}
      aria-label={t('Page {{page}}', { page: pageNumber })}
      style={{ width, aspectRatio }}
    >
      <div
        className="ohif-pdf-surface"
        ref={surface}
      />
      {failed && (
        <div role="alert">{t('Unable to render PDF page {{page}}', { page: pageNumber })}</div>
      )}
    </div>
  );
}
