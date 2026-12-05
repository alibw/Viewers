import React, { useEffect, useState } from 'react';
import { Enums, getEnabledElement } from '@cornerstonejs/core';

type PatientPreviewOverlayProps = {
  viewportId: string;
  element: HTMLDivElement | null;
  displaySets: AppTypes.DisplaySet[];
  initialImageIndex: number;
  isPatientViewer: boolean;
};

type PreviewInstance = AppTypes.DisplaySet['instances'][number] & {
  ThumbnailUrl?: string;
  NumberOfFrames?: number;
  imageId?: string;
  url?: string;
};

type OverlayState = {
  previewLoaded: boolean;
  previewFailed: boolean;
  previewDismissed: boolean;
  dicomFailed: boolean;
  dicomRendered: boolean;
  timedOut: boolean;
};

const EMPTY_STATE: OverlayState = {
  previewLoaded: false,
  previewFailed: false,
  previewDismissed: false,
  dicomFailed: false,
  dicomRendered: false,
  timedOut: false,
};

const LOAD_TIMEOUT_MS = 20_000;

export default function PatientPreviewOverlay({
  viewportId,
  element,
  displaySets,
  initialImageIndex,
  isPatientViewer,
}: PatientPreviewOverlayProps) {
  const selectedImageIndex = Number.isInteger(initialImageIndex) ? initialImageIndex : 0;
  const displaySet = displaySets.length === 1 ? displaySets[0] : undefined;
  const orderedInstances = (
    displaySet?.images?.length ? displaySet.images : displaySet?.instances ?? []
  ) as PreviewInstance[];
  const displaySetImageIds = orderedInstances
    .map(instance => instance.imageId ?? instance.url)
    .filter((imageId): imageId is string => typeof imageId === 'string' && imageId.length > 0);
  const imageIdsKey = displaySetImageIds.join('\n');
  const targetImageId = displaySetImageIds[selectedImageIndex];
  const firstInstance = orderedInstances[0];
  const thumbnailUrl =
    isPatientViewer &&
    selectedImageIndex === 0 &&
    displaySet &&
    !displaySet.isOverlayDisplaySet &&
    targetImageId
      ? firstInstance?.ThumbnailUrl
      : undefined;
  const [overlayState, setOverlayState] = useState<OverlayState>(EMPTY_STATE);
  const currentState = overlayState;
  const isMultiImageSeries =
    Number(displaySet?.numImages) > 1 || Number(firstInstance?.NumberOfFrames) > 1;

  useEffect(() => {
    if (!isPatientViewer || !element) {
      return;
    }

    const markDicomRendered = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail?.element !== element || detail?.viewportStatus === 'preRender') {
        return;
      }

      const enabledElement = getEnabledElement(element);
      if (!enabledElement || enabledElement.viewportId !== viewportId) {
        return;
      }

      const currentImageId = enabledElement.viewport.getCurrentImageId?.();
      const isDisplayedSeriesImage =
        currentImageId && imageIdsKey.split('\n').includes(currentImageId);

      if (isDisplayedSeriesImage) {
        setOverlayState(state => ({ ...state, dicomRendered: true }));
      }
    };

    const dismissPreviewOnScroll = () => {
      setOverlayState(state => ({ ...state, previewDismissed: true }));
    };

    const markDicomFailed = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (targetImageId && detail?.imageId !== targetImageId) {
        return;
      }
      setOverlayState(state => ({ ...state, dicomFailed: true }));
    };

    element.addEventListener(Enums.Events.IMAGE_RENDERED, markDicomRendered);
    element.addEventListener(Enums.Events.IMAGE_LOAD_ERROR, markDicomFailed);
    element.addEventListener(Enums.Events.STACK_VIEWPORT_SCROLL, dismissPreviewOnScroll);

    const timeout = window.setTimeout(() => {
      setOverlayState(state => ({ ...state, timedOut: true }));
      const diagnostics = (window as any).__RAOUF_OHIF_PERF__;
      diagnostics?.imageRenderTimedOut?.(LOAD_TIMEOUT_MS);
    }, LOAD_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeout);
      element.removeEventListener(Enums.Events.IMAGE_RENDERED, markDicomRendered);
      element.removeEventListener(Enums.Events.IMAGE_LOAD_ERROR, markDicomFailed);
      element.removeEventListener(Enums.Events.STACK_VIEWPORT_SCROLL, dismissPreviewOnScroll);
    };
  }, [
    element,
    imageIdsKey,
    isPatientViewer,
    selectedImageIndex,
    targetImageId,
    viewportId,
  ]);

  if (!isPatientViewer || !element || currentState.dicomRendered) {
    return null;
  }

  const showPreview = Boolean(
    thumbnailUrl && currentState.previewLoaded && !currentState.previewDismissed
  );
  const retryButton = currentState.timedOut || currentState.dicomFailed ? (
    <button
      type="button"
      onClick={() => window.location.reload()}
      style={{
        marginTop: 8,
        border: '1px solid #aaa',
        borderRadius: 4,
        padding: '5px 12px',
        color: 'white',
        background: '#333',
        cursor: 'pointer',
      }}
    >
      تلاش دوباره
    </button>
  ) : null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        color: 'white',
        background: '#000',
        pointerEvents: 'auto',
      }}
    >
      {thumbnailUrl ? (
        <img
          src={thumbnailUrl}
          alt=""
          decoding="async"
          fetchPriority="low"
          onLoad={() => {
            setOverlayState(state => ({ ...state, previewLoaded: true }));
            const diagnostics = (window as any).__RAOUF_OHIF_PERF__;
            diagnostics?.previewVisible?.();
          }}
          onError={() => {
            setOverlayState(state => ({ ...state, previewFailed: true }));
            const diagnostics = (window as any).__RAOUF_OHIF_PERF__;
            diagnostics?.previewFailed?.();
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            opacity: showPreview ? 1 : 0,
          }}
        />
      ) : null}
      <div
        style={{
          position: 'absolute',
          right: 8,
          bottom: 8,
          left: 8,
          padding: '8px 12px',
          borderRadius: 4,
          textAlign: 'center',
          background: 'rgba(0, 0, 0, 0.82)',
        }}
      >
        {showPreview ? (
          <>
            <div>
              {isMultiImageSeries
                ? 'پیش‌نمایش فریم اول؛ دریافت بقیهٔ سری ادامه دارد.'
                : 'پیش‌نمایش؛ دریافت تصویر اصلی ادامه دارد.'}
            </div>
            <div>مناسب تشخیص پزشکی نیست.</div>
            {currentState.dicomFailed ? <div>بارگذاری تصویر اصلی ناموفق بود.</div> : null}
          </>
        ) : currentState.timedOut ? (
          <div>بارگذاری تصویر اصلی طول کشیده است.</div>
        ) : currentState.dicomFailed ? (
          <div>بارگذاری تصویر اصلی ناموفق بود.</div>
        ) : currentState.previewFailed ? (
          <div>پیش‌نمایش در دسترس نیست؛ در حال بارگذاری تصویر اصلی…</div>
        ) : (
          <div>در حال بارگذاری تصویر…</div>
        )}
        {retryButton}
      </div>
    </div>
  );
}
