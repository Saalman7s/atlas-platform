import { Table } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { Filter, Search, UserRoundPlus, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardFooter,
  CardHeader,
  CardHeading,
  CardTable,
  CardToolbar,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DataGrid, useDataGrid } from '@/components/ui/data-grid';
import { DataGridColumnVisibility } from '@/components/ui/data-grid-column-visibility';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { getRoleLabels, WorkspaceMember } from '../../workspace-member-shared';

function TableToolbar({ onInvite }: { onInvite: () => void }) {
  const { t } = useTranslation();
  const { table: dataGridTable } = useDataGrid();
  return (
    <CardToolbar>
      <Button onClick={onInvite}>
        <UserRoundPlus />
        {t('workspace.members.common.addMember')}
      </Button>
      <DataGridColumnVisibility
        table={dataGridTable}
        trigger={<Button variant="outline">{t('workspace.members.tableCard.columnsButton')}</Button>}
      />
    </CardToolbar>
  );
}

interface MembersTableCardProps {
  table: Table<WorkspaceMember>;
  filteredCount: number;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  selectedRoles: string[];
  onSelectedRolesChange: (roles: string[]) => void;
  roleCounts: Record<string, number>;
  onInvite: () => void;
}

export function MembersTableCard({
  table,
  filteredCount,
  searchQuery,
  onSearchQueryChange,
  selectedRoles,
  onSelectedRolesChange,
  roleCounts,
  onInvite,
}: MembersTableCardProps) {
  const { t } = useTranslation();
  const roleLabels = getRoleLabels(t);

  return (
    <DataGrid
      table={table}
      recordCount={filteredCount}
      tableLayout={{
        columnsPinnable: true,
        columnsMovable: true,
        columnsVisibility: true,
        cellBorder: true,
      }}
    >
      <Card>
        <CardHeader>
          <CardHeading>
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder={t('workspace.members.tableCard.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  className="ps-9 w-44"
                />
                {searchQuery.length > 0 && (
                  <Button
                    mode="icon"
                    variant="ghost"
                    className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
                    onClick={() => onSearchQueryChange('')}
                  >
                    <X />
                  </Button>
                )}
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">
                    <Filter />
                    {t('workspace.members.tableCard.roleFilterButton')}
                    {selectedRoles.length > 0 && (
                      <Badge size="sm" variant="outline">
                        {selectedRoles.length}
                      </Badge>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-44 p-3" align="start">
                  <div className="space-y-3">
                    <div className="text-xs font-medium text-muted-foreground">
                      {t('workspace.members.tableCard.roleFilterLabel')}
                    </div>
                    <div className="space-y-3">
                      {Object.keys(roleCounts).map((role) => (
                        <div key={role} className="flex items-center gap-2.5">
                          <Checkbox
                            id={`role-${role}`}
                            checked={selectedRoles.includes(role)}
                            onCheckedChange={(checked) =>
                              onSelectedRolesChange(
                                checked
                                  ? [...selectedRoles, role]
                                  : selectedRoles.filter((r) => r !== role),
                              )
                            }
                          />
                          <Label
                            htmlFor={`role-${role}`}
                            className="grow flex items-center justify-between font-normal gap-1.5"
                          >
                            {roleLabels[role] ?? role}
                            <span className="text-muted-foreground">
                              {roleCounts[role]}
                            </span>
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </CardHeading>
          <TableToolbar onInvite={onInvite} />
        </CardHeader>
        <CardTable>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  );
}
