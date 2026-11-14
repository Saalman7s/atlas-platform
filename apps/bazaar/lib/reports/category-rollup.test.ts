import { describe, expect, it } from 'vitest'
import { buildCategoryRollup, flattenCategoryTree } from './category-rollup'

// شناسه‌های فرضی برای درخت آزمایشی:
//   ریشه (root) → لبنیات (dairy) → ماست (yogurt)
//                              → پنیر (cheese)
//             → نان (bread)
const ROOT = '/root/'
const DAIRY = '/root/dairy/'
const YOGURT = '/root/dairy/yogurt/'
const CHEESE = '/root/dairy/cheese/'
const BREAD = '/root/bread/'

describe('buildCategoryRollup', () => {
  it('subtotal والد باید برابر مجموع برگ‌ها به‌علاوهٔ فروش مستقیم خودش باشد', () => {
    const items = [
      { categoryPath: YOGURT, categoryName: 'ماست', amount: 100_000 },
      { categoryPath: CHEESE, categoryName: 'پنیر', amount: 50_000 },
      { categoryPath: DAIRY, categoryName: 'لبنیات', amount: 20_000 }, // فروش مستقیم از دسته
    ]

    const tree = buildCategoryRollup(items)
    const flat = flattenCategoryTree(tree)

    const dairy = flat.find((n) => n.path === DAIRY)
    expect(dairy).toBeDefined()
    // subtreeTotal = ماست + پنیر + مستقیم لبنیات
    expect(dairy!.subtreeTotal).toBe(170_000) // 100_000 + 50_000 + 20_000
    // directTotal = فقط فروش مستقیم لبنیات
    expect(dairy!.directTotal).toBe(20_000)
  })

  it('subtreeTotal ریشه باید برابر جمع کل همهٔ قلم‌ها باشد', () => {
    const items = [
      { categoryPath: YOGURT, categoryName: 'ماست', amount: 100_000 },
      { categoryPath: CHEESE, categoryName: 'پنیر', amount: 50_000 },
      { categoryPath: BREAD, categoryName: 'نان', amount: 80_000 },
    ]

    const tree = buildCategoryRollup(items)
    const flat = flattenCategoryTree(tree)

    const root = flat.find((n) => n.path === ROOT)
    expect(root).toBeDefined()
    // ریشه همهٔ ۳ قلم را در subtreeTotal دارد
    expect(root!.subtreeTotal).toBe(230_000) // 100 + 50 + 80 k
    expect(root!.directTotal).toBe(0) // هیچ قلمی مستقیم از root نبوده
  })

  it('برگ: directTotal == subtreeTotal (فرزندی ندارد)', () => {
    const items = [{ categoryPath: YOGURT, categoryName: 'ماست', amount: 60_000 }]

    const tree = buildCategoryRollup(items)
    const flat = flattenCategoryTree(tree)

    const yogurt = flat.find((n) => n.path === YOGURT)
    expect(yogurt!.directTotal).toBe(60_000)
    expect(yogurt!.subtreeTotal).toBe(60_000)
  })

  it('فرزندان هر والد بر اساس subtreeTotal نزولی مرتب می‌شوند', () => {
    const items = [
      { categoryPath: YOGURT, categoryName: 'ماست', amount: 10_000 },
      { categoryPath: CHEESE, categoryName: 'پنیر', amount: 90_000 },
    ]

    const tree = buildCategoryRollup(items)
    const flat = flattenCategoryTree(tree)

    const dairy = flat.find((n) => n.path === DAIRY)!
    expect(dairy.children[0].path).toBe(CHEESE) // پنیر بیشتر → اول
    expect(dairy.children[1].path).toBe(YOGURT)
  })

  it('قلم با path نامعتبر نادیده گرفته می‌شود', () => {
    const items = [
      { categoryPath: 'invalid-path', categoryName: 'بد', amount: 999 },
      { categoryPath: YOGURT, categoryName: 'ماست', amount: 50_000 },
    ]

    const tree = buildCategoryRollup(items)
    const flat = flattenCategoryTree(tree)

    const yogurt = flat.find((n) => n.path === YOGURT)
    expect(yogurt!.subtreeTotal).toBe(50_000) // path نامعتبر اثر نگذاشته
  })

  it('آرایهٔ خالی → درخت خالی', () => {
    expect(buildCategoryRollup([])).toEqual([])
  })
})
