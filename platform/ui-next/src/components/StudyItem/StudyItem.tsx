import React from 'react';
import classnames from 'classnames';
import { ThumbnailList } from '../ThumbnailList';

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../Accordion';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { formatJalaliDicomDate } from '../../utils/jalaliDate';

const StudyItem = ({
  date,
  description,
  orderName,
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
  singleColumnThumbnails = false,
  showDicomStudySummary = false,
  ThumbnailMenuItems,
  StudyMenuItems,
  StudyInstanceUID,
}: withAppTypes) => {
  const displayDate = formatJalaliDicomDate(date ?? '') || date || '';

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
        <AccordionTrigger className={classnames('hover:bg-accent bg-popover group w-full rounded')}>
          <div
            className={classnames(
              'flex w-full flex-row overflow-hidden',
              showDicomStudySummary ? 'min-h-[68px] items-center py-[5px]' : 'h-[40px]'
            )}
          >
            <div
              className={classnames(
                'flex w-full items-center justify-between',
                showDicomStudySummary ? 'flex-col gap-[3px]' : 'flex-row'
              )}
            >
              {showDicomStudySummary ? (
                <>
                  <div className="flex w-full items-center justify-between gap-1 text-[12px]">
                    <span className="text-foreground min-w-0 truncate font-semibold">
                      {modalities}
                    </span>
                    <span className="text-foreground shrink-0 font-semibold">{numInstances}</span>
                  </div>
                  <div className="text-muted-foreground w-full text-left text-[12px] leading-4">
                    {displayDate}
                  </div>
                  {orderName && (
                    <Tooltip>
                      <TooltipContent>{orderName}</TooltipContent>
                      <TooltipTrigger
                        className="w-full"
                        asChild
                      >
                        <div className="text-muted-foreground w-full truncate text-left text-[12px]">
                          {orderName}
                        </div>
                      </TooltipTrigger>
                    </Tooltip>
                  )}
                </>
              ) : (
                <>
                  <div className="flex min-w-0 flex-col items-start text-[13px]">
                    <Tooltip>
                      <TooltipContent>{displayDate}</TooltipContent>
                      <TooltipTrigger
                        className="w-full"
                        asChild
                      >
                        <div className="text-foreground h-[18px] w-full overflow-hidden truncate whitespace-nowrap text-left">
                          {displayDate}
                        </div>
                      </TooltipTrigger>
                    </Tooltip>
                    <Tooltip>
                      <TooltipContent>{description}</TooltipContent>
                      <TooltipTrigger
                        className="w-full"
                        asChild
                      >
                        <div className="text-muted-foreground h-[18px] w-full overflow-hidden truncate whitespace-nowrap text-left">
                          {description}
                        </div>
                      </TooltipTrigger>
                    </Tooltip>
                  </div>
                  <div className="text-muted-foreground flex flex-col items-end pl-[10px] text-[12px]">
                    <div className="max-w-[150px] overflow-hidden text-ellipsis">{modalities}</div>
                    <div>{numInstances}</div>
                  </div>
                </>
              )}
              {StudyMenuItems && (
                <div className="ml-2 flex items-center">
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
              singleColumnThumbnails={singleColumnThumbnails}
              ThumbnailMenuItems={ThumbnailMenuItems}
            />
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
};

export { StudyItem };
