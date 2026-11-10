// app/api/chat/transcribe — kept as an alias so the chat composer (card
// ۲۰, `voice-input.tsx`) keeps working at its old URL. SMO-M49 card 3 moved
// the actual handler to `app/api/voice/transcribe/route.ts`, the one
// canonical voice-transcription route for any panel input; this file just
// re-exports its `GET`/`POST`. `dynamic` is declared directly here too
// (not re-exported) — Next's route-segment config is read via static
// analysis of each route file's own exports, not by following re-exports.
export { GET, POST } from '../../voice/transcribe/route'
export const dynamic = 'force-dynamic'
