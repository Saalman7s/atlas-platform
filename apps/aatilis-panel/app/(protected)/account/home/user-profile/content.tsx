'use client';

import { ChangeEvent, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { ControllerRenderProps, useForm } from 'react-hook-form';
import { LoaderCircleIcon } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { getInitials } from '@/lib/helpers';
import { Avatar, AvatarFallback, AvatarImage } from '@atlas/ui';
import { Button } from '@atlas/ui';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardHeading,
  CardTitle,
} from '@atlas/ui';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@atlas/ui';
import { ContentLoader } from '@atlas/ui';
import { Input } from '@atlas/ui';

const ProfileSchema = z.object({
  name: z.string().min(1, 'نام الزامی است').max(50, 'نام نباید بیشتر از ۵۰ کاراکتر باشد'),
  avatarFile: z
    .instanceof(File)
    .nullable()
    .optional()
    .refine((file) => !file || file.size <= 1024 * 1024, {
      message: 'حجم تصویر باید کمتر از ۱ مگابایت باشد',
    })
    .refine(
      (file) => !file || ['image/jpeg', 'image/png', 'image/gif'].includes(file.type),
      { message: 'فقط فرمت‌های JPG، PNG یا GIF مجاز است' },
    ),
  avatarAction: z.string().optional(),
});

type ProfileSchemaType = z.infer<typeof ProfileSchema>;

interface AccountUser {
  name: string | null;
  email: string;
  avatar: string | null;
}

export function AccountUserProfileContent() {
  const queryClient = useQueryClient();
  const { data: session, update: updateSession } = useSession();

  const { data: user, isLoading } = useQuery<AccountUser>({
    queryKey: ['account-profile'],
    queryFn: async () => {
      const response = await apiFetch('/api/user-management/account');
      if (!response.ok) {
        const { message } = await response.json();
        throw new Error(message);
      }
      return response.json();
    },
  });

  const [avatarExistingPreview, setAvatarExistingPreview] = useState<
    string | null
  >(null);
  const [avatarAttachedPreview, setAvatarAttachedPreview] = useState<
    string | null
  >(null);
  const avatarFileRef = useRef<HTMLInputElement | null>(null);

  const [prevAvatar, setPrevAvatar] = useState<string | null | undefined>();
  if (user && user.avatar !== prevAvatar) {
    setPrevAvatar(user.avatar);
    setAvatarExistingPreview(user.avatar);
    setAvatarAttachedPreview(null);
  }

  const form = useForm<ProfileSchemaType>({
    resolver: zodResolver(ProfileSchema),
    values: {
      name: user?.name || '',
      avatarFile: null,
      avatarAction: '',
    },
    mode: 'onSubmit',
  });

  const mutation = useMutation({
    mutationFn: async (values: ProfileSchemaType) => {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('avatarAction', values.avatarAction || '');
      if (values.avatarFile instanceof File) {
        formData.append('avatarFile', values.avatarFile);
      }

      const response = await apiFetch('/api/user-management/account/profile', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const { message } = await response.json();
        throw new Error(message);
      }

      return response.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: ['account-profile'] });
      toast.success('پروفایل با موفقیت به‌روزرسانی شد');
      if (session) {
        updateSession({ user: updatedUser });
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'خطایی رخ داد');
    },
  });

  const isProcessing = mutation.status === 'pending';

  const handleRemoveAvatar = () => {
    setAvatarExistingPreview(null);
    form.setValue('avatarFile', null);
    form.setValue('avatarAction', 'remove', { shouldDirty: true });
  };

  const handleCancelAvatar = () => {
    setAvatarAttachedPreview(null);
    if (user?.avatar) {
      setAvatarExistingPreview(user.avatar);
    }
    form.setValue('avatarFile', null);
    form.setValue('avatarAction', '', { shouldDirty: true });
  };

  const handleChangeAvatar = (
    e: ChangeEvent<HTMLInputElement>,
    field: ControllerRenderProps<ProfileSchemaType, 'avatarFile'>,
  ) => {
    const file = e.target.files?.[0] || null;
    field.onChange(file);
    form.setValue('avatarFile', file);
    form.setValue('avatarAction', 'save', { shouldDirty: true });

    if (file) {
      const reader = new FileReader();
      reader.onload = () => setAvatarAttachedPreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setAvatarAttachedPreview(null);
    }
  };

  const handleSubmit = (values: ProfileSchemaType) => {
    mutation.mutate(values);
  };

  if (isLoading || !user) {
    return <ContentLoader className="mt-[10%]" />;
  }

  return (
    <Card>
      <CardHeader className="py-4">
        <CardHeading>
          <CardTitle>پروفایل</CardTitle>
          <CardDescription>مدیریت اطلاعات پروفایل شما</CardDescription>
        </CardHeading>
      </CardHeader>
      <CardContent className="py-8">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6 lg:w-[500px] mx-auto"
          >
            <FormField
              control={form.control}
              name="avatarFile"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-5">
                    <Avatar className="size-24">
                      <AvatarImage
                        src={avatarAttachedPreview || avatarExistingPreview || undefined}
                        alt={user.name || ''}
                      />
                      <AvatarFallback className="text-2xl">
                        {getInitials(user.name || user.email)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <FormLabel>تصویر پروفایل</FormLabel>
                      <FormControl className="my-1.5">
                        <div className="flex flex-col space-y-1">
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => avatarFileRef.current?.click()}
                            >
                              انتخاب تصویر
                            </Button>
                            {avatarAttachedPreview && (
                              <Button type="button" variant="outline" onClick={handleCancelAvatar}>
                                لغو
                              </Button>
                            )}
                            {user.avatar && avatarExistingPreview && !avatarAttachedPreview && (
                              <Button type="button" variant="outline" onClick={handleRemoveAvatar}>
                                حذف
                              </Button>
                            )}
                          </div>
                          <input
                            ref={avatarFileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleChangeAvatar(e, field)}
                          />
                        </div>
                      </FormControl>
                      <FormDescription>
                        فرمت‌های PNG، JPG یا GIF زیر ۱ مگابایت پشتیبانی می‌شود.
                      </FormDescription>
                      <FormMessage />
                    </div>
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>نام</FormLabel>
                  <FormControl>
                    <Input placeholder="نام خود را وارد کنید" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormItem>
              <FormLabel>ایمیل</FormLabel>
              <Input value={user.email} disabled />
            </FormItem>

            <div className="flex justify-end gap-2.5">
              <Button
                type="submit"
                disabled={!form.formState.isDirty || isProcessing}
              >
                {isProcessing && <LoaderCircleIcon className="animate-spin" />}
                ذخیره تغییرات
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
