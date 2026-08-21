import { Request, Response, NextFunction } from 'express';

type RateLimitOptions = {
  windowMs: number;
  maxRequests: number;
};

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

export function createRateLimitMiddleware(options: RateLimitOptions) {
  const entries = new Map<string, RateLimitEntry>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${req.ip}:${req.method}:${req.path}`;
    const existing = entries.get(key);

    if (!existing || existing.resetAt <= now) {
      entries.set(key, {
        count: 1,
        resetAt: now + options.windowMs,
      });
      setRateLimitHeaders(res, options.maxRequests, 1, now + options.windowMs);
      next();
      return;
    }

    existing.count += 1;
    setRateLimitHeaders(res, options.maxRequests, existing.count, existing.resetAt);

    if (existing.count > options.maxRequests) {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'تعداد درخواست‌ها بیش از حد مجاز است',
        },
      });
      return;
    }

    next();
  };
}

function setRateLimitHeaders(
  res: Response,
  limit: number,
  currentCount: number,
  resetAt: number,
): void {
  const remaining = Math.max(0, limit - currentCount);
  const resetSeconds = Math.max(0, Math.ceil((resetAt - Date.now()) / 1000));

  res.setHeader('X-RateLimit-Limit', String(limit));
  res.setHeader('X-RateLimit-Remaining', String(remaining));
  res.setHeader('X-RateLimit-Reset', String(resetSeconds));
}
