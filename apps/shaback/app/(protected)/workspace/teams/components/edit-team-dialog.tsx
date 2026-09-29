import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Team } from './team-card-helpers';

interface EditTeamDialogProps {
  editTeam: Team | null;
  onClose: () => void;
  editName: string;
  onEditNameChange: (value: string) => void;
  saving: boolean;
  onSubmit: () => void;
}

export function EditTeamDialog({
  editTeam,
  onClose,
  editName,
  onEditNameChange,
  saving,
  onSubmit,
}: EditTeamDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={!!editTeam} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('workspace.teams.editDialog.title')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>{t('workspace.teams.common.nameLabel')}</Label>
            <Input
              value={editName}
              onChange={(e) => onEditNameChange(e.target.value)}
              disabled={saving}
              onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t('workspace.teams.common.cancel')}
          </Button>
          <Button onClick={onSubmit} disabled={saving || !editName.trim()}>
            {saving ? t('workspace.teams.editDialog.saving') : t('workspace.teams.editDialog.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
