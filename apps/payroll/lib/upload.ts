import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

const UPLOAD_DIR = process.env.UPLOAD_DIR || '/app/uploads/payslips'
const MAX_FILE_SIZE = 10 * 1024 * 1024

export function validateFileSize(file: File): boolean {
  return file.size <= MAX_FILE_SIZE
}

export function getFileType(file: File): 'image' | 'pdf' {
  if (file.type === 'application/pdf') return 'pdf'
  return 'image'
}

export function extractIdentifierFromFileName(fileName: string): string {
  const nameWithoutExt = path.parse(fileName).name
  // Extract everything before first underscore or space (keep hyphens for codes like P-MSH-004)
  const match = nameWithoutExt.match(/^([^_\s]+)/)
  return match ? match[1] : nameWithoutExt
}

export interface UploadResult {
  filePath: string
  fileType: 'image' | 'pdf'
}

export async function saveUploadedFile(
  file: File,
  contractId: string,
  year: number,
  month: number
): Promise<UploadResult> {
  const fileType = getFileType(file)
  const ext = fileType === 'pdf' ? '.pdf' : path.extname(file.name) || '.jpg'

  const dir = path.join(UPLOAD_DIR, contractId, String(year), String(month).padStart(2, '0'))
  await mkdir(dir, { recursive: true })

  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`
  const filePath = path.join(dir, fileName)

  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(filePath, buffer)

  return { filePath, fileType }
}
