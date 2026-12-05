const DIAGNOSTICS_KEY = '__RAOUF_OHIF_PERF__';

function round(value) {
  return Number.isFinite(value) ? Math.round(value * 10) / 10 : null;
}

function normalizeImageId(imageId) {
  if (typeof imageId !== 'string' || !imageId) {
    return null;
  }

  const urlValue = imageId.replace(/^(?:wadouri|dicomweb):/i, '');

  try {
    return new URL(urlValue, window.location.origin).href;
  } catch {
    return null;
  }
}

function classifyResource(entry) {
  try {
    const path = new URL(entry.name).pathname.toLowerCase();

    if (path.includes('/thumbnail')) {
      return 'thumbnail';
    }
    if (path.includes('/wado') || path.includes('/instances/')) {
      return 'dicom';
    }
    if (/(?:\/study|\/studies)\/?$/.test(path)) {
      return 'metadata';
    }
  } catch {
    return null;
  }

  return null;
}

function createDiagnostics() {
  const state = {
    activeImageId: null,
    decodedAt: null,
    firstDicomRenderLogged: false,
    firstPreviewLogged: false,
    metadataStartedAt: null,
    viewportPreparationAt: null,
    viewportReadyAt: null,
    resourceEntries: new Map(),
    resourceBatch: {
      metadata: 0,
      dicom: 0,
      thumbnail: 0,
      encodedBodyBytes: 0,
      knownSizeResources: 0,
    },
    resourceBatchTimer: null,
  };

  const now = () => performance.now();
  const emit = (stage, fields = {}) => {
    console.info('[OHIF_PERF]', {
      timestampUtc: new Date().toISOString(),
      stage,
      sinceNavigationMs: round(now()),
      ...fields,
    });
  };

  const flushResourceBatch = () => {
    if (state.resourceBatchTimer !== null) {
      window.clearTimeout(state.resourceBatchTimer);
      state.resourceBatchTimer = null;
    }

    const batch = state.resourceBatch;
    if (!batch.metadata && !batch.dicom && !batch.thumbnail) {
      return;
    }

    emit('background-resource-batch', {
      metadataRequests: batch.metadata,
      dicomRequests: batch.dicom,
      thumbnailRequests: batch.thumbnail,
      encodedBodyBytes: batch.knownSizeResources ? batch.encodedBodyBytes : null,
      resourcesWithVisibleSize: batch.knownSizeResources,
    });

    state.resourceBatch = {
      metadata: 0,
      dicom: 0,
      thumbnail: 0,
      encodedBodyBytes: 0,
      knownSizeResources: 0,
    };
  };

  const recordResource = entry => {
    const kind = classifyResource(entry);
    if (!kind) {
      return;
    }

    const requestStartUtc = new Date(performance.timeOrigin + entry.fetchStart).toISOString();
    const timingAccessible = entry.requestStart > 0 && entry.responseStart > 0;
    const metrics = {
      kind,
      requestStartUtc,
      initiatorType: entry.initiatorType || 'unknown',
      preRequestMs: timingAccessible ? round(entry.requestStart - entry.fetchStart) : null,
      ttfbMs: timingAccessible ? round(entry.responseStart - entry.requestStart) : null,
      transferMs: timingAccessible ? round(entry.responseEnd - entry.responseStart) : null,
      requestMs: round(entry.duration),
      responseStatus: entry.responseStatus || null,
      transferBytes: entry.transferSize > 0 ? entry.transferSize : null,
      encodedBodyBytes: entry.encodedBodySize > 0 ? entry.encodedBodySize : null,
      decodedBodyBytes: entry.decodedBodySize > 0 ? entry.decodedBodySize : null,
      detailedTimingAvailable: timingAccessible,
    };

    state.resourceBatch[kind] += 1;
    if (metrics.encodedBodyBytes !== null) {
      state.resourceBatch.encodedBodyBytes += metrics.encodedBodyBytes;
      state.resourceBatch.knownSizeResources += 1;
    }

    const activeImageRequest =
      kind === 'dicom' && state.activeImageId && normalizeImageId(entry.name) === state.activeImageId;

    if (activeImageRequest) {
      state.resourceEntries.set(entry.name, {
        ...metrics,
        responseEnd: entry.responseEnd,
      });
      emit('active-image-network-complete', metrics);
      if (state.viewportReadyAt !== null) {
        emit('viewport-to-image-request', {
          elapsedMs: round(entry.fetchStart - state.viewportReadyAt),
          timingNote: 'Time from viewport data setup to browser fetch start; includes client scheduling.',
        });
      }
    }

    if (state.resourceBatchTimer === null) {
      state.resourceBatchTimer = window.setTimeout(flushResourceBatch, 500);
    }
  };

  if (typeof PerformanceObserver !== 'undefined') {
    try {
      const observer = new PerformanceObserver(list => {
        list.getEntries().forEach(recordResource);
      });
      observer.observe({ type: 'resource', buffered: true });
    } catch {
      emit('resource-timing-unavailable');
    }
  } else {
    emit('resource-timing-unavailable');
  }

  return {
    beginMetadataFetch() {
      const startedAt = now();
      state.metadataStartedAt = state.metadataStartedAt ?? startedAt;
      emit('metadata-request-start');
      return { startedAt };
    },

    completeMetadataFetch(request, { status, headersAt, parseAndBodyMs, declaredBodyBytes, studyCount }) {
      emit('metadata-ready', {
        status,
        fetchToHeadersMs: round(headersAt - request.startedAt),
        bodyDownloadAndJsonParseMs: round(parseAndBodyMs),
        declaredEncodedBodyBytes: declaredBodyBytes,
        studyCount,
      });
    },

    failMetadataFetch(request, { status, errorType }) {
      emit('metadata-request-failed', {
        status: status || null,
        elapsedMs: round(now() - request.startedAt),
        errorType: errorType || 'unknown',
      });
    },

    beginViewportPreparation(imageId) {
      if (state.viewportPreparationAt !== null) {
        return;
      }

      state.activeImageId = normalizeImageId(imageId);
      state.viewportPreparationAt = now();
      emit('viewport-preparation-start', {
        hasActiveImage: Boolean(state.activeImageId),
      });
    },

    viewportDataReady() {
      if (state.viewportReadyAt !== null) {
        return;
      }

      state.viewportReadyAt = now();
      emit('viewport-data-ready', {
        preparationMs: state.viewportPreparationAt === null
          ? null
          : round(state.viewportReadyAt - state.viewportPreparationAt),
        metadataToViewportMs: state.metadataStartedAt === null
          ? null
          : round(state.viewportReadyAt - state.metadataStartedAt),
      });
    },

    imageDecoded(imageId) {
      if (!state.activeImageId || normalizeImageId(imageId) !== state.activeImageId || state.decodedAt !== null) {
        return;
      }

      state.decodedAt = now();
      let resource = [...state.resourceEntries.entries()].find(
        ([name]) => normalizeImageId(name) === state.activeImageId
      )?.[1];
      if (!resource) {
        const entry = performance.getEntriesByType('resource').find(
          candidate =>
            classifyResource(candidate) === 'dicom' &&
            normalizeImageId(candidate.name) === state.activeImageId
        );
        resource = entry ? { responseEnd: entry.responseEnd } : null;
      }

      emit('cornerstone-image-loaded', {
        downloadToImageReadyMs: resource?.responseEnd
          ? round(state.decodedAt - resource.responseEnd)
          : null,
        timingNote: 'Cornerstone IMAGE_LOADED fires after the image loader has produced the image; post-download time may include scheduling and decode.',
      });
    },

    dicomRendered(imageId) {
      if (
        state.firstDicomRenderLogged ||
        !state.activeImageId ||
        normalizeImageId(imageId) !== state.activeImageId
      ) {
        return;
      }

      state.firstDicomRenderLogged = true;
      emit('first-dicom-rendered', {
        metadataToRenderMs: state.metadataStartedAt === null
          ? null
          : round(now() - state.metadataStartedAt),
        viewportToRenderMs: state.viewportReadyAt === null
          ? null
          : round(now() - state.viewportReadyAt),
        imageReadyToRenderMs: state.decodedAt === null ? null : round(now() - state.decodedAt),
      });
      flushResourceBatch();
    },

    previewVisible() {
      if (state.firstPreviewLogged) {
        return;
      }

      state.firstPreviewLogged = true;
      emit('first-visible-preview');
      flushResourceBatch();
    },

    previewFailed() {
      emit('preview-load-failed');
    },

    imageRenderTimedOut(timeoutMs) {
      emit('image-render-timeout', { timeoutMs });
      flushResourceBatch();
    },

    imageLoadFailed(imageId) {
      if (state.activeImageId && normalizeImageId(imageId) === state.activeImageId) {
        emit('active-image-load-failed');
      }
    },
  };
}

export default function getOhifPerformanceDiagnostics() {
  if (typeof window === 'undefined' || typeof performance === 'undefined') {
    return null;
  }

  if (!window[DIAGNOSTICS_KEY]) {
    window[DIAGNOSTICS_KEY] = createDiagnostics();
  }

  return window[DIAGNOSTICS_KEY];
}
