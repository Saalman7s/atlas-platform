// پوسته‌ی مشترک هر بخش رزومه — عنوان (h3) + محتوا. برای نگه‌داشتن «ساختار معنایی واحد»ی
// که spec خواسته: هر چهار قالب همین تگ‌ها را با همین ترتیب رندر می‌کنند (h1 یک‌بار در
// ProfileHeader، بعد از آن h3 برای هر بخش)؛ فقط کلاس‌ها/چیدمان (as='card' یا 'plain')
// فرق دارد، نه ساختار.
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

interface ResumeSectionProps {
  title: string
  children: React.ReactNode
  as?: 'card' | 'plain'
  wrapperClassName?: string
  wrapperStyle?: React.CSSProperties
  headingClassName?: string
  headingStyle?: React.CSSProperties
  bodyClassName?: string
}

export function ResumeSection({
  title,
  children,
  as = 'card',
  wrapperClassName,
  wrapperStyle,
  headingClassName,
  headingStyle,
  bodyClassName,
}: ResumeSectionProps) {
  if (as === 'plain') {
    return (
      <section className={wrapperClassName} style={wrapperStyle}>
        <h3 className={headingClassName ?? 'text-base font-semibold leading-none tracking-tight'} style={headingStyle}>
          {title}
        </h3>
        <div className={bodyClassName ?? 'mt-3'}>{children}</div>
      </section>
    )
  }
  return (
    <Card className={wrapperClassName} style={wrapperStyle}>
      <CardHeader>
        <CardTitle className={headingClassName} style={headingStyle}>{title}</CardTitle>
      </CardHeader>
      <CardContent className={bodyClassName}>{children}</CardContent>
    </Card>
  )
}
