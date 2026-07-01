// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/ (pattern)
'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MoreHorizontal, Settings, Trash2, RotateCcw, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { deleteTenant, rotateTenantToken } from '../actions/tenant.actions';

interface Props {
  tenant: { id: string; name: string };
}

export function TenantRowActions({ tenant }: Props) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleDelete() {
    startTransition(async () => {
      await deleteTenant(tenant.id);
      router.refresh();
    });
  }

  function handleRotate() {
    startTransition(async () => {
      const res = await rotateTenantToken(tenant.id);
      alert(`Token جدید:\n${res.apiToken}\n\nاین پنجره را ببندید و token را ذخیره کنید.`);
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" disabled={isPending}>
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/tenants/${tenant.id}`}>
              <Eye className="me-2 size-3.5" />
              جزئیات
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/tenants/${tenant.id}`}>
              <Settings className="me-2 size-3.5" />
              تنظیمات Provider
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleRotate}>
            <RotateCcw className="me-2 size-3.5" />
            تجدید Token
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="me-2 size-3.5" />
            حذف
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف Tenant</AlertDialogTitle>
            <AlertDialogDescription>
              Tenant «{tenant.name}» و تمام سفارشات مرتبط حذف خواهند شد. این عملیات قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>لغو</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
