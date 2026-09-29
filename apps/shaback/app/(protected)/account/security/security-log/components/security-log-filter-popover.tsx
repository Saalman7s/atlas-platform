'use client';

import { useTranslation } from 'react-i18next';
import { Filter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

interface SecurityLogFilterPopoverProps {
  selectedSeverities: string[];
  severityCounts: Record<string, number>;
  onSeverityChange: (checked: boolean, severity: string) => void;
}

export function SecurityLogFilterPopover({
  selectedSeverities,
  severityCounts,
  onSeverityChange,
}: SecurityLogFilterPopoverProps) {
  const { t } = useTranslation();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Filter className="size-3.5" />
          {t('account.security.log.filterButton')}
          {selectedSeverities.length > 0 && (
            <Badge
              variant="primary"
              size="sm"
              className="rounded-full size-5 p-0 flex items-center justify-center"
            >
              {selectedSeverities.length}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-40 p-3" align="start">
        <div className="space-y-3">
          <div className="text-xs font-medium text-muted-foreground">
            {t('account.security.log.filtersLabel')}
          </div>
          <div className="space-y-3">
            {Object.keys(severityCounts).map((severity) => (
              <div key={severity} className="flex items-center gap-2.5">
                <Checkbox
                  id={severity}
                  checked={selectedSeverities.includes(severity)}
                  onCheckedChange={(checked) =>
                    onSeverityChange(checked === true, severity)
                  }
                />
                <Label
                  htmlFor={severity}
                  className="grow flex items-center justify-between font-normal gap-1.5"
                >
                  {severity}
                  <span className="text-muted-foreground">
                    {severityCounts[severity]}
                  </span>
                </Label>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
