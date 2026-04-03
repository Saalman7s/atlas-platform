#!/usr/bin/env bash
set -euo pipefail

API_BASE="${API_BASE:-http://localhost:4010}"
TOKEN="${TOKEN:-dev-token-default}"
PROVIDER="${PROVIDER:-standard}"
POLL_ATTEMPTS="${POLL_ATTEMPTS:-25}"
POLL_INTERVAL="${POLL_INTERVAL:-2}"

workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT

input_file="$workdir/smoke-input.jpg"
if command -v convert >/dev/null 2>&1; then
  convert -size 768x768 xc:'#7dd3fc' "$input_file"
else
  base64 -d > "$input_file" <<'B64'
/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxAQEBUQEA8QDw8QDxAQEA8QEA8QFREWFhUVFRUYHSggGBolGxUVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGxAQGy0lHyUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAAEAAgMBIgACEQEDEQH/xAAXAAADAQAAAAAAAAAAAAAAAAAAAQID/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEAMQAAAB6AA//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAEP/aAAgBAwEBPwEf/8QAFBEBAAAAAAAAAAAAAAAAAAAAEP/aAAgBAgEBPwEf/8QAFBABAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQABPyF//9k=
B64
fi

echo "[smoke] uploading input file..."
upload_json="$(curl -sS -X POST "${API_BASE}/api/v1/orders/upload" \
  -H "Authorization: Bearer ${TOKEN}" \
  -F "file=@${input_file}")"

INPUT_FILE_ID="$(node -e "const o=JSON.parse(process.argv[1]); console.log(o?.inputFile?.id || '');" "$upload_json")"
if [[ -z "$INPUT_FILE_ID" ]]; then
  echo "[smoke] upload failed: $upload_json" >&2
  exit 1
fi

echo "[smoke] creating order..."
order_payload="$(cat <<JSON
{
  "externalId": "SMOKE-$(date +%s)",
  "services": ["portrait_retouch", "background_remove"],
  "customPrompt": "smoke test prompt",
  "outputCount": 1,
  "priority": "NORMAL",
  "provider": "${PROVIDER}",
  "inputFileId": "${INPUT_FILE_ID}"
}
JSON
)"

order_json="$(curl -sS -X POST "${API_BASE}/api/v1/orders" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d "$order_payload")"

ORDER_ID="$(node -e "const o=JSON.parse(process.argv[1]); console.log(o?.orderId || '');" "$order_json")"
if [[ -z "$ORDER_ID" ]]; then
  echo "[smoke] order create failed: $order_json" >&2
  exit 1
fi

echo "[smoke] order_id=${ORDER_ID}"
status="PENDING"
for ((i=1; i<=POLL_ATTEMPTS; i++)); do
  sleep "$POLL_INTERVAL"
  status_json="$(curl -sS -H "Authorization: Bearer ${TOKEN}" "${API_BASE}/api/v1/orders/${ORDER_ID}")"
  status="$(node -e "const o=JSON.parse(process.argv[1]); console.log(o?.order?.status || 'UNKNOWN');" "$status_json")"
  echo "[smoke] poll ${i}/${POLL_ATTEMPTS}: ${status}"

  if [[ "$status" == "PREVIEW_READY" || "$status" == "PRINT_READY" ]]; then
    break
  fi

  if [[ "$status" == "FAILED" ]]; then
    echo "[smoke] order failed: $status_json" >&2
    exit 1
  fi
done

if [[ "$status" != "PREVIEW_READY" && "$status" != "PRINT_READY" ]]; then
  echo "[smoke] timeout waiting for PREVIEW_READY/PRINT_READY" >&2
  exit 1
fi

echo "[smoke] releasing HQ..."
release_json="$(curl -sS -X POST "${API_BASE}/api/v1/orders/${ORDER_ID}/release" \
  -H "Authorization: Bearer ${TOKEN}")"
release_status="$(node -e "const o=JSON.parse(process.argv[1]); console.log(o?.status || o?.statusCode || '');" "$release_json")"

if [[ "$release_status" != "PRINT_READY" && "$release_status" != "201" ]]; then
  echo "[smoke] release result: $release_json"
fi

echo "[smoke] done"
echo "[smoke] upload=${INPUT_FILE_ID} order=${ORDER_ID}"
