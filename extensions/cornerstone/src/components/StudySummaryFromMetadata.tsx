import React from 'react';
import { DicomMetadataStore } from '@ohif/core';
import { StudySummary, formatJalaliDicomDate } from '@ohif/ui-next';

export function StudySummaryFromMetadata(props) {
  const { StudyInstanceUID } = props;
  if (!StudyInstanceUID) {
    return null;
  }
  const studyMeta = DicomMetadataStore.getStudy(StudyInstanceUID);
  if (!studyMeta?.series?.length) {
    return null;
  }

  const instanceMeta = studyMeta.series[0].instances[0];
  const { StudyDate, StudyDescription } = instanceMeta;

  return (
    <StudySummary
      date={formatJalaliDicomDate(StudyDate)}
      description={StudyDescription}
    />
  );
}
