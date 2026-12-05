import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Enums, getEnabledElement } from '@cornerstonejs/core';

import PatientPreviewOverlay from './PatientPreviewOverlay';

jest.mock('@cornerstonejs/core', () => ({
  Enums: {
    Events: {
      IMAGE_RENDERED: 'IMAGE_RENDERED',
      IMAGE_LOAD_ERROR: 'IMAGE_LOAD_ERROR',
      STACK_VIEWPORT_SCROLL: 'STACK_VIEWPORT_SCROLL',
    },
  },
  getEnabledElement: jest.fn(),
}));

const getEnabledElementMock = getEnabledElement as jest.Mock;
const viewportId = 'patient-preview-test-viewport';
const element = document.createElement('div');
let activeImageId = 'image-1';

function displaySet({
  uid = 'series-1',
  imageId = 'image-1',
  thumbnailUrl = '/thumbnail/1',
  numImages = 1,
} = {}) {
  const image = {
    imageId,
    url: imageId,
    SOPInstanceUID: imageId,
    ThumbnailUrl: thumbnailUrl,
    NumberOfFrames: numImages,
  };

  return {
    displaySetInstanceUID: uid,
    instances: [image],
    images: [image],
    numImages,
    isOverlayDisplaySet: false,
  } as unknown as AppTypes.DisplaySet;
}

function renderOverlay({
  isPatientViewer = true,
  series = displaySet(),
}: {
  isPatientViewer?: boolean;
  series?: AppTypes.DisplaySet;
} = {}) {
  const key = `${series.displaySetInstanceUID}:${series.instances[0].SOPInstanceUID}`;
  return render(
    React.createElement(PatientPreviewOverlay, {
      key,
      viewportId,
      element,
      displaySets: [series],
      initialImageIndex: 0,
      isPatientViewer,
    })
  );
}

function dispatchViewportEvent(eventName: string, detail: Record<string, unknown>) {
  act(() => {
    element.dispatchEvent(new CustomEvent(eventName, { detail: { element, ...detail } }));
  });
}

beforeEach(() => {
  activeImageId = 'image-1';
  getEnabledElementMock.mockReturnValue({
    viewportId,
    viewport: {
      getCurrentImageId: () => activeImageId,
    },
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('PatientPreviewOverlay', () => {
  it('does not change an AdminPanel viewport', () => {
    const { container } = renderOverlay({ isPatientViewer: false });

    expect(container.firstChild).toBeNull();
  });

  it('shows a labeled preview for the selected multi-image series and hides it after DICOM render', () => {
    const { container } = renderOverlay({ series: displaySet({ numImages: 61 }) });
    const image = container.querySelector('img');
    fireEvent.load(image);

    expect(screen.getByText(/پیش‌نمایش فریم اول/)).toBeTruthy();
    expect(screen.getByText(/مناسب تشخیص پزشکی نیست/)).toBeTruthy();

    expect(image.style.opacity).toBe('1');

    dispatchViewportEvent(Enums.Events.IMAGE_RENDERED, { viewportStatus: 'rendered' });

    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('keeps the JPEG preview when DICOM loading fails and offers retry', () => {
    const { container } = renderOverlay();
    const image = container.querySelector('img');
    fireEvent.load(image);

    dispatchViewportEvent(Enums.Events.IMAGE_LOAD_ERROR, { imageId: 'image-1' });

    expect(image.style.opacity).toBe('1');
    expect(screen.getByText(/بارگذاری تصویر اصلی ناموفق بود/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'تلاش دوباره' })).toBeTruthy();
  });

  it('continues DICOM loading when the JPEG preview fails', () => {
    const { container } = renderOverlay();
    const image = container.querySelector('img');

    fireEvent.error(image);
    expect(screen.getByText(/پیش‌نمایش در دسترس نیست/)).toBeTruthy();

    dispatchViewportEvent(Enums.Events.IMAGE_RENDERED, { viewportStatus: 'rendered' });

    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('does not let a late JPEG response cover a DICOM image that already rendered', () => {
    const { container } = renderOverlay();
    const image = container.querySelector('img');

    dispatchViewportEvent(Enums.Events.IMAGE_RENDERED, { viewportStatus: 'rendered' });
    expect(container.querySelector('[role="status"]')).toBeNull();

    fireEvent.load(image);
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('ignores a late render from a previous series after the viewport selection changes', () => {
    const { container, rerender } = renderOverlay();
    fireEvent.load(container.querySelector('img'));

    const nextSeries = displaySet({
      uid: 'series-2',
      imageId: 'image-2',
      thumbnailUrl: '/thumbnail/2',
    });
    rerender(
      React.createElement(PatientPreviewOverlay, {
        key: `${nextSeries.displaySetInstanceUID}:${nextSeries.instances[0].SOPInstanceUID}`,
        viewportId,
        element,
        displaySets: [nextSeries],
        initialImageIndex: 0,
        isPatientViewer: true,
      })
    );

    activeImageId = 'image-1';
    dispatchViewportEvent(Enums.Events.IMAGE_RENDERED, { viewportStatus: 'rendered' });
    expect(container.querySelector('[role="status"]')).toBeTruthy();

    fireEvent.load(container.querySelector('img'));
    expect(container.querySelector('img').getAttribute('src')).toBe('/thumbnail/2');
    expect(container.querySelector('img').style.opacity).toBe('1');
  });

  it('shows retry after the DICOM load timeout', () => {
    jest.useFakeTimers();
    renderOverlay();

    act(() => {
      jest.advanceTimersByTime(20_000);
    });

    expect(screen.getByText(/بارگذاری تصویر اصلی طول کشیده است/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'تلاش دوباره' })).toBeTruthy();
  });
});
