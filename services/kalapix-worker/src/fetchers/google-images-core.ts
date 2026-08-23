/** Pure URL validation ported from playwright_fetcher.py's `_is_valid_image_url`. */
export function isValidImageUrl(url: string): boolean {
  const low = url.toLowerCase();
  const invalidPatterns = ['encrypted-tbn', 'gstatic.com', 'google.com/images', 'googleapis.com', 'youtube.com', 'data:image'];
  if (invalidPatterns.some((p) => low.includes(p))) return false;
  const validExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  return validExtensions.some((ext) => low.includes(ext));
}
