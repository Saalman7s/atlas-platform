'use client';

import { Fragment, use } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { KeenIcon } from '@/components/ui/keenicons';
import { EditPersonalInfo } from '../_components/edit-personal-info';
import { EditContactInfo } from '../_components/edit-contact-info';
import { EditWorkInfo } from '../_components/edit-work-info';
import { EditBankInfo } from '../_components/edit-bank-info';
import { usePersonnel, usePatchPersonnel } from '@/hooks/use-personnel';

interface Props { params: Promise<{ id: string }> }

export default function EditPersonnelPage({ params }: Props) {
  const { id } = use(params);
  const { data, isLoading, isError } = usePersonnel(id);
  const patchMutation = usePatchPersonnel();

  async function handleSaveField(field: string, value: string) {
    await patchMutation.mutateAsync(
      { id, data: { [field]: value } },
      {
        onSuccess: () => toast.success('ذخیره شد'),
        onError: (err: Error) => toast.error(err.message || 'خطا در ذخیره'),
      }
    );
  }

  if (isLoading) {
    return (
      <Container>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 lg:gap-7.5 py-6">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-64 w-full rounded-xl" />)}
        </div>
      </Container>
    );
  }

  if (isError || !data?.data) {
    return (
      <Container>
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
          <KeenIcon icon="information-2" className="text-3xl text-destructive" />
          <p>خطا در بارگذاری اطلاعات پرسنل</p>
          <Link href="/dashboard/personnel" className="text-primary text-sm hover:underline">بازگشت به لیست</Link>
        </div>
      </Container>
    );
  }

  const person = data.data;

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>ویرایش پروفایل</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              {person.firstName} {person.lastName} — کد: {person.personnelCode}
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href={`/dashboard/personnel/${id}`}>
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
              <EditPersonalInfo personnel={person as any} onSave={handleSaveField} />
              <EditWorkInfo personnel={person as any} onSave={handleSaveField} />
            </div>
          </div>
          {/* ستون راست */}
          <div className="col-span-1">
            <div className="grid gap-5 lg:gap-7.5">
              <EditContactInfo personnel={person as any} onSave={handleSaveField} />
              <EditBankInfo personnel={person as any} onSave={handleSaveField} />
            </div>
          </div>
        </div>
      </Container>
    </Fragment>
  );
}
