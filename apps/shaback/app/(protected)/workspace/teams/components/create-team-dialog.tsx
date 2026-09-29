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

interface CreateTeamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamName: string;
  onTeamNameChange: (value: string) => void;
  creating: boolean;
  onSubmit: () => void;
}

export function CreateTeamDialog({
  open,
  onOpenChange,
  teamName,
  onTeamNameChange,
  creating,
  onSubmit,
}: CreateTeamDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('workspace.teams.createDialog.title')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>{t('workspace.teams.common.nameLabel')}</Label>
            <Input
              value={teamName}
              onChange={(e) => onTeamNameChange(e.target.value)}
              placeholder={t('workspace.teams.createDialog.namePlaceholder')}
              disabled={creating}
              onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={creating}>
            {t('workspace.teams.common.cancel')}
          </Button>
          <Button onClick={onSubmit} disabled={creating || !teamName.trim()}>
            {creating ? t('workspace.teams.createDialog.creating') : t('workspace.teams.createDialog.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
