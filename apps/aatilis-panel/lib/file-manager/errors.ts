export class FileManagerError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

export class InvalidPathError extends FileManagerError {
  constructor() {
    super("Invalid path", 400)
  }
}

export class NotFoundError extends FileManagerError {
  constructor() {
    super("File not found", 404)
  }
}

export class PermissionError extends FileManagerError {
  constructor() {
    super("Permission denied", 403)
  }
}
