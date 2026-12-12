import { formatJalaliDicomDate } from '@ohif/ui-next';

export default {
  'viewportOverlay.topLeft': [
    {
      id: 'PatientName',
      inheritsFrom: 'ohif.overlayItem',
      label: 'Name:',
      title: 'Patient name',
      condition: ({ referenceInstance }) => referenceInstance?.PatientName,
      contentF: ({ referenceInstance, formatters }) =>
        formatters.formatPN(referenceInstance.PatientName),
    },
    {
      id: 'PatientID',
      inheritsFrom: 'ohif.overlayItem',
      label: 'PID:',
      title: 'Patient ID',
      attribute: 'PatientID',
      condition: ({ referenceInstance }) => referenceInstance?.PatientID,
    },
    {
      id: 'StudyDate',
      inheritsFrom: 'ohif.overlayItem',
      label: 'Date:',
      title: 'Study date',
      condition: ({ referenceInstance }) => referenceInstance?.StudyDate,
      contentF: ({ referenceInstance }) => formatJalaliDicomDate(referenceInstance.StudyDate),
    },
    {
      id: 'SeriesDescription',
      inheritsFrom: 'ohif.overlayItem',
      label: '',
      title: 'Series description',
      condition: ({ referenceInstance }) => {
        return referenceInstance && referenceInstance.SeriesDescription;
      },
      contentF: ({ referenceInstance }) => referenceInstance.SeriesDescription,
    },
  ],
  'viewportOverlay.topRight': [],
  'viewportOverlay.bottomLeft': [
    {
      id: 'WindowLevel',
      inheritsFrom: 'ohif.overlayItem.windowLevel',
      title: 'Window Level',
    },
    {
      id: 'ZoomLevel',
      inheritsFrom: 'ohif.overlayItem.zoomLevel',
      condition: props => {
        const activeToolName = props.toolGroupService.getActiveToolForViewport(props.viewportId);
        return activeToolName === 'Zoom';
      },
    },
  ],
  'viewportOverlay.bottomRight': [
    {
      id: 'InstanceNumber',
      inheritsFrom: 'ohif.overlayItem.instanceNumber',
      title: 'Instance Number',
    },
  ],
};
