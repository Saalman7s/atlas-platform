import { isValidImageUrl } from './google-images-core';

describe('isValidImageUrl', () => {
  it('rejects gstatic/tbn/tracking urls and requires an image extension', () => {
    expect(isValidImageUrl('https://encrypted-tbn0.gstatic.com/images?q=x')).toBe(false);
    expect(isValidImageUrl('https://shop.ir/photo.jpg')).toBe(true);
    expect(isValidImageUrl('https://shop.ir/photo')).toBe(false);
  });
});
