-- AddColumn monthAmount to Installment
-- مبلغ این ماه: شامل خریدهای یک‌قسطه + باقی‌مانده رُندسازی اقساط چندماهه
ALTER TABLE "Installment" ADD COLUMN "monthAmount" DECIMAL(15,0) NOT NULL DEFAULT 0;
