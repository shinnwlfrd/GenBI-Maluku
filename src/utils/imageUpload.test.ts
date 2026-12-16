import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupportedPhotoFile } from './imageUpload';

function file(type: string, size: number): File {
  const value = new File([], 'photo', { type });
  Object.defineProperty(value, 'size', { value: size });
  return value;
}

test('photo upload accepts PNG, JPEG, and WebP up to 10 MB', () => {
  for (const type of ['image/png', 'image/jpeg', 'image/webp']) {
    assert.equal(isSupportedPhotoFile(file(type, 10 * 1024 * 1024)), true);
  }
  assert.equal(isSupportedPhotoFile(file('image/png', 10 * 1024 * 1024 + 1)), false);
  assert.equal(isSupportedPhotoFile(file('image/gif', 100)), false);
  assert.equal(isSupportedPhotoFile(file('text/plain', 100)), false);
});
