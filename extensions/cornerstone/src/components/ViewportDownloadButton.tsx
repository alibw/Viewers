import React from 'react';
import i18n from '@ohif/i18n';
import {
  ToolButton,
  ToolButtonList,
  ToolButtonListDefault,
  ToolButtonListDivider,
  ToolButtonListDropDown,
  ToolButtonListItem,
} from '@ohif/ui-next';

type ViewportDownloadButtonProps = React.ComponentProps<typeof ToolButton> & {
  onOpenSettings: () => void;
};

export default function ViewportDownloadButton({
  onOpenSettings,
  ...buttonProps
}: ViewportDownloadButtonProps) {
  const { id, icon, disabled, onInteraction } = buttonProps;

  return (
    <ToolButtonList>
      <ToolButtonListDefault>
        <ToolButton {...buttonProps} />
      </ToolButtonListDefault>
      <ToolButtonListDivider />
      <div data-cy={`${id}-split-button-secondary`}>
        <ToolButtonListDropDown
          disabled={disabled}
          triggerLabel={i18n.t('Tools:Download options')}
        >
          <ToolButtonListItem
            icon={icon}
            onSelect={() => onInteraction?.({ itemId: id })}
          >
            <span className="pl-1">{i18n.t('Tools:Download JPG')}</span>
          </ToolButtonListItem>
          <ToolButtonListItem onSelect={onOpenSettings}>
            <span className="pl-1">{i18n.t('Tools:Download High Quality Image')}</span>
          </ToolButtonListItem>
        </ToolButtonListDropDown>
      </div>
    </ToolButtonList>
  );
}
