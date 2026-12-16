// A tab restriction only subtracts access. Domain grants still apply when it is cleared.
export const tabs = [
  ['explore', 'کاوش', ['explore', 'post', 'compose'], ['explore', 'home/people']],
  ['feed', 'خانه و مطالب', ['feed'], ['feed']],
  ['search', 'جست‌وجو', ['search', 'users/search', 'roshdaneh/search'], ['search', 'users/search']],
  ['messages', 'پیام‌ها', ['messages', 'chat', 'room', 'saved-messages'], ['conversations', 'messages', 'realtime/token']],
  ['library', 'کتابخانه و کتاب‌ها', ['library', 'books', 'shelves'], ['library', 'books']],
  ['activities', 'ثبت فعالیت', ['roshdaneh/record-activity'], ['activities']],
  ['planner', 'برنامه‌ریز و اهداف', ['goals', 'roshdaneh/planner'], ['goals', 'planner']],
  ['clubs', 'باشگاه‌ها', ['clubs', 'roshdaneh/clubs'], ['clubs', 'organizations/clubs']],
  ['attendance', 'حضور و غیاب و نتایج', ['roshdaneh/attendance'], ['attendance']],
  ['hosting', 'میزبان', ['hosting', 'roshdaneh/mizban'], ['hosting', 'mizban']],
  ['assessments', 'ارزیابی‌ها', ['assessments', 'roshdaneh/exams'], ['assessments']],
  ['itekaf', 'اعتکاف', ['itekaf', 'roshdaneh/itekaf'], ['itekaf']],
  ['challenges', 'چالش‌ها', ['challenges', 'roshdaneh/challenges'], ['reading-challenges']],
  ['programs', 'ثبت‌نام‌ها و اردوها', ['roshdaneh/programs'], []],
  ['shop', 'فروشگاه', ['shop'], []],
  ['payment', 'پرداخت‌ها', ['payment', 'roshdaneh/payment'], []],
  ['notifications', 'اعلان‌ها', ['notifications'], ['notifications']],
  ['growth', 'رشدانه+', ['roshdaneh'], []],
] as const

export function restricted(path: string, denied: readonly string[]) {
  const api = path.startsWith('/api/')
  const relative = path.replace(/^\/(api|dashboard)\//, '')
  return tabs.some(([key, , pages, routes]) => denied.includes(key) &&
    (api ? routes : pages).some(prefix => relative === prefix || relative.startsWith(prefix + '/')))
}
