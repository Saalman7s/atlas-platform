-- AlterTable: حذف فیلد isCooperativeMember (منسوخ‌شده — عضویت تعاونی اکنون از روی Share.quantity > 0 تعیین می‌شود)
ALTER TABLE "Personnel" DROP COLUMN IF EXISTS "isCooperativeMember";
