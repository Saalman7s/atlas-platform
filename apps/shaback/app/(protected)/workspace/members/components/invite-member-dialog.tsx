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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phone: string;
  onPhoneChange: (value: string) => void;
  role: string;
  onRoleChange: (value: string) => void;
  inviting: boolean;
  onSubmit: () => void;
}

export function InviteMemberDialog({
  open,
  onOpenChange,
  phone,
  onPhoneChange,
  role,
  onRoleChange,
  inviting,
  onSubmit,
}: InviteMemberDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('workspace.members.inviteDialog.title')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>{t('workspace.members.inviteDialog.phoneLabel')}</Label>
            <Input
              placeholder={t('workspace.members.inviteDialog.phonePlaceholder')}
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              disabled={inviting}
            />
          </div>
          <div className="space-y-2">
            <Label>{t('workspace.members.inviteDialog.roleLabel')}</Label>
            <Select value={role} onValueChange={onRoleChange} disabled={inviting}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">{t('workspace.members.inviteDialog.roleMember')}</SelectItem>
                <SelectItem value="admin">{t('workspace.members.inviteDialog.roleAdmin')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={inviting}>
            {t('workspace.members.inviteDialog.cancel')}
          </Button>
          <Button onClick={onSubmit} disabled={inviting || !phone.trim()}>
            {inviting ? t('workspace.members.inviteDialog.submitting') : t('workspace.members.inviteDialog.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
