/**
 * Pure helper: maps a file name + MIME type to the right SVG icon path.
 * Card SMO-M35/G.
 *
 * SVG source: vendor/metronic/metronic-tailwind-react-demos/public/media/file-types/
 * Assets copied to: apps/smart-org/public/media/file-types/
 */

/** Resolved icon for a file attachment. */
export interface FileIcon {
  /** Absolute URL path for <img src>, e.g. '/media/file-types/pdf.svg' */
  icon: string
  /** True when the file should be rendered as an image preview (img tag). */
  isImage: boolean
}

const BASE = '/media/file-types/'

/** Extension → icon filename (without .svg). */
const EXT_MAP: Record<string, string> = {
  // Documents
  pdf: 'pdf',
  doc: 'doc',
  docx: 'word',
  xls: 'xls',
  xlsx: 'excel',
  ppt: 'ppt',
  pptx: 'powerpoint',
  // Text/data
  txt: 'txt',
  md: 'txt',
  log: 'txt',
  csv: 'txt',
  // Code
  js: 'js',
  ts: 'javascript',
  tsx: 'javascript',
  jsx: 'javascript',
  css: 'css',
  php: 'php',
  sql: 'sql',
  // Design
  ai: 'ai',
  psd: 'psd',
  fig: 'figma',
  figma: 'figma',
  svg: 'svg',
  // Archives
  zip: 'zip',
  rar: 'zip',
  '7z': 'zip',
  tar: 'zip',
  gz: 'zip',
  iso: 'iso',
  // Media
  mp3: 'mp3',
  wav: 'mp3',
  ogg: 'mp3',
  mp4: 'video',
  mkv: 'video',
  mov: 'video',
  // Other
  apk: 'apk',
  ttf: 'font',
  otf: 'font',
  woff: 'font',
  woff2: 'font',
  eml: 'mail',
}

/** MIME prefix/type → icon filename fallback when extension lookup misses. */
const MIME_MAP: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml': 'word',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml': 'excel',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml': 'powerpoint',
  'application/zip': 'zip',
  'application/x-rar': 'zip',
  'application/x-7z-compressed': 'zip',
  'application/vnd.android.package-archive': 'apk',
  'text/plain': 'txt',
  'text/csv': 'txt',
  'text/html': 'txt',
  'text/javascript': 'js',
  'text/css': 'css',
  'application/sql': 'sql',
  'audio/': 'mp3',
  'video/': 'video',
  'font/': 'font',
  'message/': 'mail',
}

/**
 * Returns the icon path and whether the file is an image preview.
 * Falls back to `text.svg` for unrecognised types.
 */
export function fileIconFor({ name, mime }: { name: string; mime: string }): FileIcon {
  const isImage = mime.startsWith('image/')
  if (isImage) {
    return { icon: `${BASE}image.svg`, isImage: true }
  }

  // Extension lookup (primary)
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  const byExt = EXT_MAP[ext]
  if (byExt) return { icon: `${BASE}${byExt}.svg`, isImage: false }

  // MIME lookup (fallback): try full MIME then prefix
  for (const [key, val] of Object.entries(MIME_MAP)) {
    if (mime === key || mime.startsWith(key)) {
      return { icon: `${BASE}${val}.svg`, isImage: false }
    }
  }

  return { icon: `${BASE}text.svg`, isImage: false }
}
