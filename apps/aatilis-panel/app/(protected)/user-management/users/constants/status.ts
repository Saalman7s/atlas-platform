import { UserStatus } from '@/app/models/user';

// Default status mapping
export const UserStatusProps = {
  [UserStatus.ACTIVE]: {
    label: 'فعال',
    variant: 'success',
  },
  [UserStatus.INACTIVE]: {
    label: 'غیرفعال',
    variant: 'warning',
  },
  [UserStatus.BLOCKED]: {
    label: 'بلاک شده',
    variant: 'destructive',
  },
};

// Function to get status properties
export const getUserStatusProps = (status: UserStatus) => {
  return UserStatusProps[status] || { label: 'نامشخص', variant: 'success' };
};
