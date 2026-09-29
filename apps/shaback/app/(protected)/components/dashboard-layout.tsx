'use client';

import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
} from '@/layouts/main/components/toolbar';
import { addDays, format } from 'date-fns';
import { faIR } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';
import { Fragment, useState } from 'react';
import { DateRange } from 'react-day-picker';
import { useTranslation } from 'react-i18next';
import { MainLightSidebarContent } from './dashboard-content';

const MainDarkSidebarPage = () => {
  const { t } = useTranslation();
  const [date, setDate] = useState<DateRange | undefined>({
    from: new Date(2025, 0, 20),
    to: addDays(new Date(2025, 0, 20), 20),
  });

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading
            title={t('dashboard.title')}
            description={t('dashboard.description')}
          />
          <ToolbarActions>
            <Popover>
              <PopoverTrigger asChild>
                <Button id="date" variant="outline" size="sm">
                  <CalendarDays size={16} className="me-0.5" />
                  {date?.from ? (
                    date.to ? (
                      <>
                        {format(date.from, 'dd MMM yyyy', { locale: faIR })} -{' '}
                        {format(date.to, 'dd MMM yyyy', { locale: faIR })}
                      </>
                    ) : (
                      format(date.from, 'dd MMM yyyy', { locale: faIR })
                    )
                  ) : (
                    <span>{t('dashboard.select_date_range')}</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  autoFocus
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={setDate}
                  numberOfMonths={2}
                  locale={faIR}
                />
              </PopoverContent>
            </Popover>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <MainLightSidebarContent />
      </Container>
    </Fragment>
  );
};

export { MainDarkSidebarPage };
