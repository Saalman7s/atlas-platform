/** درخت پیش‌فرض موضوعات نظرسنجی — seed می‌شود اگر tenant هنوز هیچ SurveyTopic‌ای نداشته باشد. */
export type SurveyTopicSeed = { title: string; children?: SurveyTopicSeed[] }

export const DEFAULT_SURVEY_TOPICS: SurveyTopicSeed[] = [
  { title: 'آشپزخانه' },
  {
    title: 'نظافت',
    children: [
      { title: 'صحن مسجد' },
      { title: 'درب مسجد', children: [{ title: 'ورودی' }, { title: 'بیرون مسجد' }] },
      { title: 'ظروف پذیرایی' },
    ],
  },
  { title: 'پشتیبانی' },
  { title: 'منابع مالی', children: [{ title: 'ارتباط با خیرین' }] },
  { title: 'انتظامات', children: [{ title: 'بیرونی' }, { title: 'داخلی' }] },
  { title: 'اسکان' },
  { title: 'فرهنگی' },
  { title: 'رسانه' },
  { title: 'تاسیسات' },
  { title: 'آبدارخانه', children: [{ title: 'چای' }, { title: 'آب و شربت' }] },
  { title: 'پذیرش و ثبت‌نام', children: [{ title: 'سرعت پذیرش' }, { title: 'برخورد پرسنل' }] },
  { title: 'تردد و کنترل ورود' },
  { title: 'امانات' },
  { title: 'کیفیت غذا', children: [{ title: 'صبحانه' }, { title: 'ناهار' }, { title: 'شام' }] },
  { title: 'بهداشت سرویس‌ها و وضوخانه' },
]
