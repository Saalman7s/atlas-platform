// پوستهٔ نمایشی CRM — کارت ۰۲: قفل‌کردن تضمین‌های صورت‌حساب.
//
// چرا این تست وجود دارد: تنها چیزی که این دمو را بی‌اعتبار می‌کند، دو عددِ
// ناسازگار در دو صفحه است. مانده پایانی گردش حساب باید **دقیقاً** همان مانده‌ای
// باشد که سرصفحهٔ پرونده و صفحهٔ فهرست نشان می‌دهند. این‌جا برای هر ۲۵ مشتری
// سنجیده می‌شود، تا اگر فردا منطق پرداخت یا تاریخ‌ها عوض شد، شکستن این تضمین
// بی‌صدا رد نشود.
//
// Source (الگوی تست واحد کنار ماژول): apps/bazaar/lib/periods/jalali-quarter.test.ts
import { describe, expect, it } from 'vitest'
import { demoCustomers, findDemoCustomer } from '../../demo-data'
import { buildCustomerStatement } from './statement'

const customers = demoCustomers.map((customer) => {
  const full = findDemoCustomer(customer.id)
  if (!full) throw new Error(`customer ${customer.id} missing from demo data`)
  return full
})

describe('buildCustomerStatement', () => {
  it('هر مشتری دمو حداقل یک فاکتور دارد (تا تست روی دادهٔ خالی سبز نشود)', () => {
    expect(customers.length).toBeGreaterThan(0)
    for (const customer of customers) {
      expect(customer.invoices.length).toBeGreaterThan(0)
    }
  })

  it('مانده پایانی دقیقاً همان مانده حساب مشتری است', () => {
    for (const customer of customers) {
      const statement = buildCustomerStatement(customer)
      expect(statement.endingBalance).toBe(customer.balance)
      expect(statement.reconciles).toBe(true)
    }
  })

  it('جمع بدهکار و بستانکار با جمع خرید و جمع پرداخت می‌خواند', () => {
    for (const customer of customers) {
      const statement = buildCustomerStatement(customer)
      expect(statement.totalDebit).toBe(customer.totalPurchases)
      expect(statement.totalCredit).toBe(customer.totalPaid)
    }
  })

  it('ردیف‌ها صعودی‌اند و مانده هر ردیف، جمع تجمعی تا خودش است', () => {
    for (const customer of customers) {
      const { entries } = buildCustomerStatement(customer)
      let running = 0
      for (let i = 0; i < entries.length; i++) {
        running += entries[i].debit - entries[i].credit
        expect(entries[i].runningBalance).toBe(running)
        if (i > 0) {
          expect(entries[i].at.localeCompare(entries[i - 1].at)).toBeGreaterThanOrEqual(0)
        }
      }
    }
  })

  it('هر فاکتور یک ردیف بدهکار دارد، و فقط فاکتور پرداخت‌شده ردیف دریافت دارد', () => {
    for (const customer of customers) {
      const { entries } = buildCustomerStatement(customer)
      for (const invoice of customer.invoices) {
        const rows = entries.filter((entry) => entry.invoiceId === invoice.id)
        const debits = rows.filter((entry) => entry.kind === 'INVOICE')
        const credits = rows.filter((entry) => entry.kind === 'PAYMENT')
        expect(debits).toHaveLength(1)
        expect(debits[0].debit).toBe(invoice.amount)
        expect(credits).toHaveLength(invoice.paid > 0 ? 1 : 0)
        if (invoice.paid > 0) {
          expect(credits[0].credit).toBe(invoice.paid)
          // وصول هرگز پیش از خودِ فاکتور و هرگز در آینده ثبت نمی‌شود
          expect(credits[0].at.localeCompare(invoice.issuedAt)).toBeGreaterThan(0)
          expect(new Date(credits[0].at).getTime()).toBeLessThanOrEqual(Date.now())
        }
      }
    }
  })

  it('فاکتور باز و سنّ قدیمی‌ترین بدهی با خودِ فاکتورها می‌خواند', () => {
    for (const customer of customers) {
      const statement = buildCustomerStatement(customer)
      const open = customer.invoices.filter((invoice) => invoice.balance > 0)
      expect(statement.openInvoiceCount).toBe(open.length)
      if (open.length === 0) {
        expect(statement.oldestOpenInvoice).toBeNull()
        expect(statement.oldestOpenDays).toBeNull()
      } else {
        const oldest = open.reduce((a, b) => (a.issuedAt.localeCompare(b.issuedAt) < 0 ? a : b))
        expect(statement.oldestOpenInvoice?.id).toBe(oldest.id)
        expect(statement.oldestOpenDays).toBeGreaterThanOrEqual(0)
      }
    }
  })
})
