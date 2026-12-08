import React from 'react';
import { ThumbnailList } from '../ThumbnailList';

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../Accordion';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

const StudyItem = ({
  date,
  description,
  numInstances,
  modalities,
  isActive,
  onClick,
  isExpanded,
  displaySets,
  activeDisplaySetInstanceUIDs,
  onClickThumbnail,
  onDoubleClickThumbnail,
  onClickUntrack,
  viewPreset = 'thumbnails',
  ThumbnailMenuItems,
  StudyMenuItems,
  StudyInstanceUID,
}: withAppTypes) => {
  return (
    <Accordion
      type="single"
      collapsible
      onClick={onClick}
      onKeyDown={() => {}}
      role="button"
      tabIndex={0}
      defaultValue={isActive ? 'study-item' : undefined}
    >
      <AccordionItem value="study-item">
        <AccordionTrigger className="hover:bg-accent bg-popover group w-full min-w-0 rounded">
          <div className="flex min-w-0 flex-1 flex-col text-left [overflow-wrap:anywhere]">
            <div className="flex flex-col text-[13px] leading-[18px]">
              <Tooltip>
                <TooltipContent>{date}</TooltipContent>
                <TooltipTrigger asChild>
                  <div className="text-foreground">{date}</div>
                </TooltipTrigger>
              </Tooltip>
              <Tooltip>
                <TooltipContent>{description}</TooltipContent>
                <TooltipTrigger asChild>
                  <div className="text-muted-foreground">{description}</div>
                </TooltipTrigger>
              </Tooltip>
            </div>
            <div className="text-muted-foreground text-[12px]">{modalities}</div>
            <div className="flex items-center justify-between text-[12px]">
              <div className="text-muted-foreground">{numInstances}</div>
              {StudyMenuItems && (
                <div className="flex shrink-0 items-center">
                  <StudyMenuItems StudyInstanceUID={StudyInstanceUID} />
                </div>
              )}
            </div>
          </div>
        </AccordionTrigger>
        <AccordionContent
          onClick={event => {
            event.stopPropagation();
          }}
        >
          {isExpanded && displaySets && (
            <ThumbnailList
              thumbnails={displaySets}
              activeDisplaySetInstanceUIDs={activeDisplaySetInstanceUIDs}
              onThumbnailClick={onClickThumbnail}
              onThumbnailDoubleClick={onDoubleClickThumbnail}
              onClickUntrack={onClickUntrack}
              viewPreset={viewPreset}
              ThumbnailMenuItems={ThumbnailMenuItems}
            />
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
};



export { StudyItem };
