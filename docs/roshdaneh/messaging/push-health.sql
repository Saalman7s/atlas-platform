-- Foundation database. Exposes aggregate chat queue health only.
SELECT
  count(*) FILTER (WHERE status = 'pending' AND "nextAttemptAt" <= now()) AS due,
  coalesce(floor(extract(epoch FROM now() - min("nextAttemptAt")
    FILTER (WHERE status = 'pending' AND "nextAttemptAt" <= now()))), 0) AS oldest_due_seconds,
  count(*) FILTER (WHERE status = 'processing') AS processing,
  count(*) FILTER (WHERE status = 'failed' AND "updatedAt" >= now() - interval '1 hour') AS failed_last_hour,
  count(*) FILTER (WHERE status = 'sent' AND "updatedAt" >= now() - interval '1 hour') AS sent_last_hour
FROM "PushJob"
WHERE "authorization"->>'kind' = 'chat'
  AND (status IN ('pending', 'processing') OR "updatedAt" >= now() - interval '1 hour');
