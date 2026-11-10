// @atlas/voice/server — transcriber client, magic-byte sniff, Persian error
// shapes and the in-flight guard. Config (transcriber URL/token) is always
// injected by the caller; this module tree never reads `process.env`.
export * from './transcriber-client'
export * from './sniff'
export * from './errors'
export * from './in-flight'
