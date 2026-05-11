'use client';

import { Fragment } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar';
import { Button } from '@/components/ui/button';
import { KeenIcon } from '@/components/ui/keenicons';
import { EditPersonalInfo } from '../components/edit-personal-info';
import { EditContactInfo } from '../components/edit-contact-info';
import { EditWorkInfo } from '../components/edit-work-info';
import { EditBankInfo } from '../components/edit-bank-info';
import { usePatchPersonnel } from '@/hooks/use-personnel';
import { usePersonnelContext } from '../components/personnel-context';

export default function EditPersonnelPage() {
  const { personnel } = usePersonnelContext();
  const patchMutation = usePatchPersonnel();

  async function handleSaveField(field: string, value: string) {
    await patchMutation.mutateAsync(
      { id: personnel.id, data: { [field]: value } },
      {
        onSuccess: () => toast.success('ذخیره شد'),
        onError: (err: Error) => toast.error(err.message || 'خطا در ذخیره'),
      }
    );
  }

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>ویرایش پروفایل</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              {personnel.firstName} {personnel.lastName} — کد: {personnel.personnelCode}
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href={`/dashboard/personnel/${personnel.id}`}>
              <Button variant="outline">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت به پروفایل
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 lg:gap-7.5">
          {/* ستون چپ */}
          <div className="col-span-1">
            <div className="grid gap-5 lg:gap-7.5">
              <EditPersonalInfo personnel={personnel as any} onSave={handleSaveField} />
              <EditContactInfo personnel={personnel as any} onSave={handleSaveField} />
            </div>
          </div>
          {/* ستون راست */}
          <div className="col-span-1">
            <div className="grid gap-5 lg:gap-7.5">
              <EditWorkInfo personnel={personnel as any} onSave={handleSaveField} />
              <EditBankInfo personnel={personnel as any} onSave={handleSaveField} />
            </div>
          </div>
        </div>
      </Container>
    </Fragment>
  );
}
