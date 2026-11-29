import { hasBannedWord } from './has-banned-word.util';

describe('hasBannedWord', () => {
  it.each([
    '씨발',
    '아씨발 짜증나',
    '시1발',
    '진짜 시발',
    '병신아',
    '이 개새끼',
    'ㅅㅂ',
    'What the FUCK',
    'you bitch',
    '死ね',
    'ガイジ',
    `씨${String.fromCharCode(0x200b)}발`,
  ])('막는다: %s', (text) => {
    expect(hasBannedWord(text)).toBe(true);
  });

  it.each([
    '오늘 다시 발표했다',
    '다시발표',
    '7시발표',
    '새끼 고양이를 봤다',
    '시발점이 된 사건',
    '아저씨 발자국',
    '텔레비전은 보지 않고 자지도 않았다',
    'class assignment in Scunthorpe',
    'パチンコ',
    '死ねない理由',
    '死ねば',
    'ガイジンの友達',
    '몽몽이',
  ])('막지 않는다: %s', (text) => {
    expect(hasBannedWord(text)).toBe(false);
  });
});
