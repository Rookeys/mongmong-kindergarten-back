/** 글자 사이에 끼워 피해 가는 숫자·기호 (예: 시1발) */
const SEPARATOR = '[0-9.*~!^]{0,2}';

/**
 * 공개되는 글(이름, 휴게실 일지)에 쓸 수 없는 말.
 * 뜻이 분명한 욕설·혐오 표현만 넣는다. 일상 표현에 섞이는 말(새끼 고양이, 다시 발표)은 걸리지 않게 앞뒤를 확인한다.
 * ponytail: 정규식 목록이라 변형을 모두 막지는 못한다. 빠져나간 글은 신고로 처리하고, 많아지면 외부 필터를 붙인다
 */
const BANNED_PATTERNS: RegExp[] = [
  // 한국어
  new RegExp(
    `(?<![가-힣0-9])(?:아|이|야|에이|개)?[씨시]${SEPARATOR}발(?!점|역|택시|자동차|표|행|송|견|레)`,
  ),
  new RegExp(`씨${SEPARATOR}발(?:놈|년|새끼)`),
  /씹(?:새|년|놈|할|발)|ㅆㅂ|ㅅㅂ/,
  new RegExp(`병${SEPARATOR}신|븅신|ㅂㅅ`),
  new RegExp(`개${SEPARATOR}(?:새끼|색기|쉐이|쌔끼)|ㄱㅅㄲ`),
  /좆|좃(?:같|까|밥)/,
  /지랄|ㅈㄹ/,
  /느금마|느개비|니애미|엠창/,
  /(?:썅|쌍|미친|걸레|씨발)(?:년|놈)/,
  /창녀|섹스/,
  /뒤져라|뒈져/,
  /김치녀|한남충|맘충|틀딱/,
  // 영어
  /\b(?:mother)?fuck\w*/,
  /\b(?:cunt|nigg(?:er|a)|faggot|whore|slut|bitch|asshole|dickhead|retard)(?:s|es|ed)?\b/,
  // 일본어
  /死ね(?![なるば])|しね(?=[!！。]|$)/,
  /キチガイ|気違い|くたばれ|クソ野郎|ガイジ(?!ン)/,
  /マンコ|まんこ|(?<!パ)チンコ|(?<!ぱ)ちんこ/,
];

/**
 * 공개할 수 없는 말이 들어 있는지 확인한다.
 */
export const hasBannedWord = (text: string): boolean => {
  // 눈에 보이지 않는 글자를 끼워 넣은 것도 찾는다
  const normalized = text
    .normalize('NFC')
    .toLowerCase()
    .replace(/\p{Cf}/gu, '');
  return BANNED_PATTERNS.some((pattern) => pattern.test(normalized));
};
