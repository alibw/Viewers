import React from 'react';
import { formatJalaliDicomDate } from '@ohif/ui-next';

export function SeriesSummaryFromDisplaySet({ displaySet }) {
  if (!displaySet) {
    return null;
  }

  const { SeriesDate, SeriesDescription, SeriesNumber = 1 } = displaySet;

  return (
    <div className="mx-2 my-0">
      <div className="text-foreground pb-1 text-sm">
        Series #{SeriesNumber} {SeriesDescription}
      </div>
      <div className="text-muted-foreground text-sm">{formatJalaliDicomDate(SeriesDate)}</div>
    </div>
  );
}
