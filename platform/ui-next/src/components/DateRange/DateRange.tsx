import * as React from 'react';
import { format as formatGregorian } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/utils';
import { Calendar } from '../Calendar';
import * as Popover from '../Popover';
import { formatJalaliDicomDate, jalaliDateLib, parseJalaliInput } from '../../utils/jalaliDate';

export type DatePickerWithRangeProps = {
  id: string;
  /** Gregorian YYYYMMDD (19921022); displayed and edited as Jalali. */
  startDate: string;
  /** Gregorian YYYYMMDD (19921022); displayed and edited as Jalali. */
  endDate: string;
  /** Callback that received { startDate: string(YYYYMMDD), endDate: string(YYYYMMDD)} */
  onChange: (value: { startDate: string; endDate: string }) => void;
};

export function DatePickerWithRange({
  className,
  id,
  startDate,
  endDate,
  onChange,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & DatePickerWithRangeProps) {
  const { t } = useTranslation('DatePicker');
  const [draft, setDraft] = React.useState<{
    startDate: string;
    endDate: string;
    start: string;
    end: string;
  } | null>(null);
  const currentDraft =
    draft && draft.startDate === startDate && draft.endDate === endDate ? draft : null;
  const start = currentDraft?.start ?? formatJalaliDicomDate(startDate, 'yyyy-MM-dd');
  const end = currentDraft?.end ?? formatJalaliDicomDate(endDate, 'yyyy-MM-dd');
  const [openEnd, setOpenEnd] = React.useState(false);

  const handleStartSelect = (selectedDate: Date | undefined) => {
    if (selectedDate) {
      const formattedDate = jalaliDateLib.format(selectedDate, 'yyyy-MM-dd');
      setDraft({ startDate, endDate, start: formattedDate, end });
      setOpenEnd(true);
      onChange({
        startDate: formatGregorian(selectedDate, 'yyyyMMdd'),
        endDate,
      });
    }
  };

  const handleEndSelect = (selectedDate: Date | undefined) => {
    if (selectedDate) {
      const formattedDate = jalaliDateLib.format(selectedDate, 'yyyy-MM-dd');
      setDraft({ startDate, endDate, start, end: formattedDate });
      setOpenEnd(false);
      onChange({
        startDate,
        endDate: formatGregorian(selectedDate, 'yyyyMMdd'),
      });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'start' | 'end') => {
    const value = e.target.value;
    const date = parseJalaliInput(value);
    if (type === 'start') {
      setDraft({ startDate, endDate, start: value, end });
      if (!value) {
        onChange({ startDate: '', endDate });
      } else if (date) {
        handleStartSelect(date);
      }
    } else {
      setDraft({ startDate, endDate, start, end: value });
      if (!value) {
        onChange({ startDate, endDate: '' });
      } else if (date) {
        handleEndSelect(date);
      }
    }
  };

  return (
    <div className={cn('flex gap-2', className)}>
      <Popover.Popover>
        <Popover.PopoverTrigger asChild>
          <div className="relative w-full">
            {!start && (
              <CalendarIcon className="text-primary absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 transform" />
            )}
            <input
              id={`${id}-start`}
              type="text"
              placeholder={t('Start', 'Start')}
              autoComplete="off"
              value={start}
              onChange={e => handleInputChange(e, 'start')}
              className={cn(
                'border-input focus:border-ring hover:text-foreground placeholder:text-muted-foreground h-7 w-full justify-start rounded border bg-background pl-1.5 pr-0.5 py-1 text-left text-base font-normal hover:bg-background'
              )}
              data-cy="input-date-range-start"
            />
          </div>
        </Popover.PopoverTrigger>
        <Popover.PopoverContent
          className="w-auto overflow-hidden p-0"
          align="start"
        >
          <Calendar
            calendarSystem="jalali"
            autoFocus
            mode="single"
            captionLayout="dropdown"
            defaultMonth={parseJalaliInput(start) ?? new Date()}
            selected={parseJalaliInput(start)}
            onSelect={handleStartSelect}
            startMonth={new Date(1900, 0)}
            endMonth={new Date(new Date().getFullYear() + 1, 11)}
            numberOfMonths={1}
          />
        </Popover.PopoverContent>
      </Popover.Popover>

      <Popover.Popover
        open={openEnd}
        onOpenChange={setOpenEnd}
      >
        <Popover.PopoverTrigger asChild>
          <div className="relative w-full">
            {!end && (
              <CalendarIcon className="text-primary absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 transform" />
            )}
            <input
              id={`${id}-end`}
              type="text"
              placeholder={t('End', 'End')}
              autoComplete="off"
              value={end}
              onChange={e => handleInputChange(e, 'end')}
              className={cn(
                'border-input focus:border-ring hover:text-foreground placeholder:text-muted-foreground h-7 w-full justify-start rounded border bg-background pl-1.5 pr-0.5 py-1 text-left text-base font-normal hover:bg-background'
              )}
              data-cy="input-date-range-end"
            />
          </div>
        </Popover.PopoverTrigger>
        <Popover.PopoverContent
          className="w-auto overflow-hidden p-0"
          align="start"
        >
          <Calendar
            calendarSystem="jalali"
            autoFocus
            mode="single"
            captionLayout="dropdown"
            defaultMonth={parseJalaliInput(end) ?? parseJalaliInput(start) ?? new Date()}
            selected={parseJalaliInput(end)}
            onSelect={handleEndSelect}
            startMonth={new Date(1900, 0)}
            endMonth={new Date(new Date().getFullYear() + 1, 11)}
            numberOfMonths={1}
          />
        </Popover.PopoverContent>
      </Popover.Popover>
    </div>
  );
}
