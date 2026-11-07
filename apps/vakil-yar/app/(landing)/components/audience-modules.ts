// داده‌ی شبکه‌ی ماژول‌های بخش دوم لندینگ (audience.tsx) — فقط داده، بی منطق.
//
// چهار مخاطب وسط شبکه‌اند و هر ماژول می‌گوید با کدام مخاطب «روشن» می‌شود:
//   base — امکانات طرح پایه‌ی همان مخاطب · pro — امکاناتی که در plans.ts زیر `golden` بودند.
//   صفحه هر دو را با هم روشن می‌کند: طرح «وکیل حرفه‌ای» (golden) از محصول حذف شد و این خدمات
//   با کسر هزینه از کیف پول عرضه می‌شوند (تصمیم سعید ۱۴۰۵/۰۷/۲۲، docs/vakil-yar/features/entitlements.md §۲).
//   تفکیک base/pro برای روزی نگه داشته شد که لندینگ بخواهد خدمات کیف‌پولی را جدا نشان دهد.
// برای سه نقش وکیل، base/pro از grants ی lib/auth/plans.ts خوانده و دستی این‌جا آمده‌اند؛
// اگر قابلیتی بین طرح‌ها جابه‌جا شد، این‌جا هم عوض شود. «سازمان‌ها و شرکت‌ها» هنوز در
// plans.ts نیست (تصمیم سعید ۱۴۰۵/۰۷/۲۲) و نگاشتش فعلاً فقط مال همین صفحه است.
//
// قاعده‌ی «فقط چیزی را تبلیغ کن که کار می‌کند» (landing-and-mobile-nav.md بند ۵): هر ماژولی
// که در محصول پوسته‌ی «به‌زودی» است یا هنوز ساخته نشده `soon: true` دارد و روی کاشی برچسب
// «به‌زودی» می‌خورد. منبع وضعیت: comingSoon در config/menu.ts.
import type { LucideIcon } from 'lucide-react'
import {
  AudioLines,
  BadgeCheck,
  Banknote,
  BellRing,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  ChartLine,
  ChartPie,
  Clock,
  Contact,
  FileSignature,
  FileSpreadsheet,
  FileStack,
  FileText,
  FolderArchive,
  FolderKanban,
  Gavel,
  GraduationCap,
  Handshake,
  Hourglass,
  IdCard,
  Inbox,
  Landmark,
  ListChecks,
  MapPin,
  MessageSquareText,
  MessagesSquare,
  Newspaper,
  PenLine,
  Receipt,
  Scale,
  ScanBarcode,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Stamp,
  Calculator,
  UserPlus,
  UserRound,
  Users,
  Video,
  Wallet,
  Zap,
} from 'lucide-react'

export type AudienceKey = 'TRAINEE' | 'INDEPENDENT' | 'SUPERVISOR' | 'ORG'

export const AUDIENCES: {
  key: AudienceKey
  title: string
  summary: string
  icon: LucideIcon
}[] = [
  { key: 'TRAINEE', title: 'وکیل کارآموز', summary: 'پرونده‌های ارجاعی، جلسات و چک‌لیست روزانه', icon: GraduationCap },
  { key: 'INDEPENDENT', title: 'وکیل پایه یک', summary: 'پرونده، موکل، مالی و برند شخصی', icon: Scale },
  { key: 'SUPERVISOR', title: 'وکیل سرپرست', summary: 'تیم، پرونده‌های دفتر و مالی یکپارچه', icon: Landmark },
  { key: 'ORG', title: 'سازمان‌ها و شرکت‌ها', summary: 'واحد حقوقی، قراردادها و وکلای طرف قرارداد', icon: Building2 },
]

export type Module = {
  label: string
  icon: LucideIcon
  soon?: boolean
  base: AudienceKey[]
  pro?: AudienceKey[]
}

const LAWYERS: AudienceKey[] = ['TRAINEE', 'INDEPENDENT', 'SUPERVISOR']
const ALL: AudienceKey[] = [...LAWYERS, 'ORG']

// ترتیب = ترتیب پر شدن شبکه (راست به چپ، ردیف به ردیف). ۲۴ تای اول در موبایل و ۳۲ تای
// اول در تبلت دیده می‌شوند، پس ماژول‌های کارکن جلوترند. عدد ۴۴ عمدی است:
// شبکه‌ی ۱۰×۶ دسکتاپ منهای ۱۶ خانه‌ی چهار کاشی مخاطب.
export const MODULES: Module[] = [
  { label: 'پرونده‌ها', icon: Briefcase, base: ALL },
  { label: 'تقویم جلسات', icon: CalendarDays, base: ALL },
  { label: 'موکلین', icon: UserRound, base: ['INDEPENDENT', 'SUPERVISOR', 'ORG'] },
  { label: 'چک‌لیست اقدامات', icon: ListChecks, base: ['TRAINEE', 'ORG'], pro: ['SUPERVISOR'] },
  { label: 'بانک قوانین', icon: BookOpen, soon: true, base: ['TRAINEE', 'ORG'] },
  { label: 'حساب مالی', icon: Wallet, base: ['INDEPENDENT'] },
  { label: 'حسابداری یکپارچه‌ی دفتر', icon: Calculator, base: ['SUPERVISOR', 'ORG'] },
  { label: 'دستیار هوش مصنوعی', icon: Sparkles, soon: true, base: ['ORG'], pro: LAWYERS },
  { label: 'کارآموزان و تخصیص پرونده', icon: UserPlus, base: ['SUPERVISOR'] },
  { label: 'همه‌ی پرونده‌های دفتر', icon: FolderKanban, base: ['SUPERVISOR', 'ORG'] },
  { label: 'آنالیز پرونده', icon: ChartLine, base: ['ORG'], pro: LAWYERS },
  { label: 'یادآوری پیامکی جلسه', icon: MessageSquareText, base: ['ORG'], pro: ['INDEPENDENT', 'SUPERVISOR'] },
  { label: 'سربرگ و مهر', icon: Stamp, base: ['INDEPENDENT', 'SUPERVISOR', 'ORG'] },
  { label: 'رزومه‌ی عمومی', icon: IdCard, base: [], pro: LAWYERS },
  { label: 'انتشار مقاله', icon: Newspaper, base: [], pro: LAWYERS },
  { label: 'کارکنان و دسترسی‌ها', icon: ShieldCheck, base: ['ORG'], pro: ['SUPERVISOR'] },
  { label: 'حضور و غیاب', icon: Clock, base: ['ORG'], pro: ['SUPERVISOR'] },
  { label: 'دستیار روزانه', icon: Zap, soon: true, base: ALL },
  { label: 'نوبت‌دهی آنلاین', icon: CalendarClock, soon: true, base: [], pro: ['INDEPENDENT'] },
  { label: 'آرشیو مدارک', icon: FolderArchive, soon: true, base: ['ORG'], pro: ['INDEPENDENT'] },
  { label: 'چت داخلی', icon: MessagesSquare, soon: true, base: ['ORG'], pro: ['SUPERVISOR'] },
  { label: 'قراردادساز', icon: FileSignature, soon: true, base: ['ORG'], pro: ['INDEPENDENT', 'SUPERVISOR'] },
  { label: 'جلسات تصویری', icon: Video, soon: true, base: ['ORG'], pro: ['INDEPENDENT'] },
  { label: 'داشبورد تحلیلی (BI)', icon: ChartPie, soon: true, base: ['ORG'], pro: ['SUPERVISOR'] },
  // ── از این‌جا به بعد فقط در تبلت (تا ۳۲) و دسکتاپ (تا ۴۴)
  { label: 'بارکدخوان پرونده', icon: ScanBarcode, soon: true, base: [], pro: ['TRAINEE', 'INDEPENDENT'] },
  { label: 'دستیار صوتی', icon: AudioLines, soon: true, base: [], pro: ['TRAINEE', 'INDEPENDENT'] },
  { label: 'کارت ویزیت الکترونیک', icon: Contact, soon: true, base: [], pro: ['INDEPENDENT'] },
  { label: 'حقوق و دستمزد', icon: Banknote, soon: true, base: ['ORG'], pro: ['SUPERVISOR'] },
  { label: 'امور مالی موکلین', icon: Receipt, soon: true, base: [], pro: ['SUPERVISOR'] },
  { label: 'اطلاع‌رسانی به موکل', icon: BellRing, soon: true, base: ['ORG'], pro: ['SUPERVISOR'] },
  { label: 'دایرکتوری وکلا', icon: MapPin, soon: true, base: LAWYERS },
  { label: 'بازارچه‌ی وکلا', icon: ShoppingBag, soon: true, base: ALL },
  // ── فقط دسکتاپ
  { label: 'فروشگاه قالب لایحه', icon: FileText, soon: true, base: ALL },
  { label: 'بیمه‌ی حرفه‌ای وکالت', icon: BadgeCheck, soon: true, base: LAWYERS },
  { label: 'مهلت‌شمار قانونی', icon: Hourglass, soon: true, base: ALL },
  { label: 'ابلاغیه‌های ثنا', icon: Inbox, soon: true, base: ['ORG'], pro: ['INDEPENDENT', 'SUPERVISOR'] },
  { label: 'امضای دیجیتال', icon: PenLine, soon: true, base: ['ORG'], pro: ['INDEPENDENT', 'SUPERVISOR'] },
  { label: 'صورت‌حساب و فاکتور', icon: FileSpreadsheet, soon: true, base: ['ORG'], pro: ['INDEPENDENT', 'SUPERVISOR'] },
  { label: 'مدیریت قراردادهای سازمان', icon: FileStack, soon: true, base: ['ORG'] },
  { label: 'وکلای طرف قرارداد', icon: Handshake, soon: true, base: ['ORG'] },
  { label: 'صورتجلسات و امور ثبتی', icon: ScrollText, soon: true, base: ['ORG'] },
  { label: 'پنل موکل', icon: Users, soon: true, base: ['ORG'], pro: ['INDEPENDENT', 'SUPERVISOR'] },
  { label: 'محاسبه‌گر هزینه‌ی دادرسی', icon: Gavel, soon: true, base: ALL },
  { label: 'اپ موبایل', icon: Smartphone, soon: true, base: ALL },
]

export function isLit(m: Module, audience: AudienceKey) {
  return m.base.includes(audience) || (m.pro?.includes(audience) ?? false)
}
