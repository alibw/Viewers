import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSystem } from '@ohif/core';
import { Icons } from '@ohif/ui-next';
import './PdfDownloadButton.css';

export function PdfDownloadButton({
  download,
  toolbar = false,
  disabled = false,
}: {
  download: (signal: AbortSignal) => Promise<void>;
  toolbar?: boolean;
  disabled?: boolean;
}) {
  const { t } = useTranslation('Tools');
  const { servicesManager } = useSystem();
  const [busy, setBusy] = useState(false);
  const [pressed, setPressed] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const label = toolbar ? t('Download study PDF reports') : 'PDF Download';

  useEffect(() => () => pending.current?.abort(), []);

  async function handleClick() {
    if (pending.current) {
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    try {
      await download(controller.signal);
    } catch {
      if (!controller.signal.aborted) {
        servicesManager.services.uiNotificationService.show({
          title: label,
          message: t('Unable to download the PDF report'),
          type: 'error',
        });
      }
    }
    pending.current = null;
    setBusy(false);
  }

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-cy="download-pdf-report"
      data-pressed={pressed || undefined}
      disabled={disabled || busy}
      onClick={handleClick}
      onPointerDown={event => {
        if (event.isPrimary && event.button === 0) {
          setPressed(true);
        }
      }}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      className={`ohif-pdf-download-button ${toolbar ? 'ohif-pdf-download-button--toolbar' : 'ohif-pdf-download-button--card'}`}
    >
      {toolbar && (
        <Icons.Download
          aria-hidden="true"
          className="size-4 shrink-0"
        />
      )}
      {toolbar ? 'PDF' : 'PDF Download'}
    </button>
  );
}
