// Persian strings for card ۳۰'s write-verb dialogs — pattern:
// `../strings.ts` (one static table per feature area).
export const consoleActionStrings = {
  // message
  messageTitle: 'ارسال پیام',
  messageDescription: 'متن عیناً به سشن مقصد فرستاده می‌شود (الگوی قاصد).',
  messagePlaceholder: 'متن پیام…',
  send: 'ارسال',
  sending: 'در حال ارسال…',
  messageDelivered: 'پیام رسید — سشن مقصد آن را پردازش کرد.',
  messageNotDelivered: 'پیام فرستاده شد ولی شاهدی بر رسیدن آن تا ۱۵ ثانیه پیدا نشد.',

  // stop
  stopTitle: 'توقف سشن',
  stopConfirm: (name: string, state: string) => `سشن «${name}» (وضعیت: ${state}) برای همیشه متوقف می‌شود و برنمی‌گردد.`,
  stopWorkingWarning: 'این سشن هم‌اکنون در حال کار است. توقف آن کار جاری را نیمه‌تمام می‌گذارد.',
  confirmWorkingLabel: 'می‌دانم در حال کار است',
  stopButton: 'توقف',
  stopping: 'در حال توقف…',
  stopped: 'سشن متوقف شد.',

  // successor
  successorTitle: 'جانشین در زنجیره‌ی موجود',
  successorDescription: 'جانشین از خودِ سلف مشتق می‌شود؛ زنجیره‌ی تازه از این‌جا ساخته نمی‌شود.',
  codePlaceholder: 'کد زنجیره (مثلاً SMO)',
  promptPlaceholder: 'پرامپت اول (متن کاربر)…',
  create: 'ساخت جانشین',
  creating: 'در حال ساخت…',
  successorSpawned: (name: string) => `جانشین ساخته شد: «${name}»`,
  successorQueued: 'درخواست ثبت شد و منتظر تایید کارشناس فنی/اپراتور است.',
  successorNoChain: 'زنجیره‌ای با این کد وجود ندارد.',

  // shared
  cancel: 'انصراف',
  genericError: 'خطایی رخ داد.',
}
