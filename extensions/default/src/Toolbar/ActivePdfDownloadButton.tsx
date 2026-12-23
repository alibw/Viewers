import React, { useSyncExternalStore } from 'react';
import { useSystem } from '@ohif/core';
import { useImageViewer, useViewportGrid } from '@ohif/ui-next';
import { PdfDownloadButton } from '../Components/PdfDownloadButton';
import { downloadPdfReports, getStudyPdfReports } from '../utils/downloadPdfReports';

export function ActivePdfDownloadButton() {
  const [{ activeViewportId, viewports }] = useViewportGrid();
  const { servicesManager } = useSystem();
  const { displaySetService } = servicesManager.services;
  const studyUIDs = useImageViewer()?.StudyInstanceUIDs;
  const displaySetUID = viewports.get(activeViewportId)?.displaySetInstanceUIDs?.[0];
  const viewportStudyUID = displaySetUID
    ? displaySetService.getDisplaySetByUID(displaySetUID)?.StudyInstanceUID
    : undefined;
  const studyUID =
    studyUIDs?.length === 1
      ? studyUIDs[0]
      : studyUIDs?.find(uid => uid === viewportStudyUID);
  const getReports = () =>
    studyUID ? getStudyPdfReports(displaySetService.getActiveDisplaySets(), studyUID) : [];
  const hasReports = useSyncExternalStore(
    onChange => {
      const subscriptions = [
        displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_CHANGED, onChange),
        displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, onChange),
      ];
      return () => subscriptions.forEach(({ unsubscribe }) => unsubscribe());
    },
    () => getReports().length > 0
  );

  return (
    <PdfDownloadButton
      key={studyUID}
      toolbar
      disabled={!hasReports}
      download={signal => downloadPdfReports(getReports(), signal)}
    />
  );
}
