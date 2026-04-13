const units = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه']
const teens = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده']
const tens = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود']
const hundreds = ['', 'یکصد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد']
const scales = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون']

function threeDigitsToWords(value: number): string {
  const parts: string[] = []
  const hundred = Math.floor(value / 100)
  const rest = value % 100

  if (hundred > 0) parts.push(hundreds[hundred])
  if (rest >= 10 && rest < 20) {
    parts.push(teens[rest - 10])
  } else {
    const ten = Math.floor(rest / 10)
    const unit = rest % 10
    if (ten > 1) parts.push(tens[ten])
    if (unit > 0) parts.push(units[unit])
  }

  return parts.join(' و ')
}

export function numberToPersianWords(input: number | string | null | undefined): string {
  const value = Number(input ?? 0)
  if (!Number.isFinite(value) || value < 0) return ''
  if (value === 0) return 'صفر'

  let rest = Math.floor(value)
  const parts: string[] = []
  let scale = 0

  while (rest > 0 && scale < scales.length) {
    const chunk = rest % 1000
    if (chunk > 0) {
      const chunkWords = threeDigitsToWords(chunk)
      parts.unshift([chunkWords, scales[scale]].filter(Boolean).join(' '))
    }
    rest = Math.floor(rest / 1000)
    scale += 1
  }

  return parts.join(' و ')
}
