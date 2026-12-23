/**
 * Sepanj Browser — Deterministic Arabic Exam Translator & Morphological Analyzer
 * مترجم و تحلیلگر همه‌فن‌حریف عربی مخصوص امتحانات و رفع اشکال (۱۰۰٪ بدون هوش مصنوعی و آفلاین)
 *
 * Covers:
 *  - Persian/Arabic keyboard normalization (ی/ي، ک/ك، أ/إ/آ/ا، ة/ه) + Harakat preservation
 *  - Attached prefix/suffix stripping (و، ف، ب، ل، ک، س، ال، أ + ضمایر متصل نصبی/جری)
 *  - All 14 Verb Sighahs (ماضی، مضارع، مضارع مجزوم/منصوب، امر، نهی، مستقبل، مجهول)
 *  - Thulathi Mujarrad + 8 Exam Mazid Babs (إفعال، تفعیل، مفاعلة، تفعّل، تفاعل، انفعال، افتعال، استفعال)
 *  - Weak, Hollow, Assimilated, Hamzated & Doubled Verbs (ناقص، اجوف، مثال، مهموز، مضاعف، افعال ناقصه)
 *  - Full 14-Sighah Conjugation Table generator
 *  - Derived Nouns & Plurals (اسم فاعل، اسم مفعول، صفت مشبهه، تفضیل، مبالغه، مکان/زمان، مثنی، جمع سالم و مکسر)
 *  - Sentence-level Exam Rules & Troubleshooting (رفع اشکال لا ناهیه/نافیه، لَم/لَن، قد، إنّ، کان، حرف جر)
 */

export type ArabicWordCategory =
  | 'verb'
  | 'noun'
  | 'pronoun'
  | 'particle'
  | 'number'
  | 'punctuation'
  | 'unknown';

export type ArabicBabId =
  | 'mujarrad'
  | 'ifal'
  | 'tafil'
  | 'mufaala'
  | 'tafaul'
  | 'tafaaul'
  | 'infial'
  | 'iftial'
  | 'istifal';

export interface ArabicPrefixMatch {
  text: string;
  meaningFa: string;
  grammaticalRole: string;
  kind: 'conjunction' | 'preposition' | 'future' | 'lam-command' | 'interrogative' | 'article';
}

export interface ArabicAttachedPronoun {
  suffix: string;
  label: string;
  meaningFa: string;
  roleWithVerb: string;
  roleWithNoun: string;
  roleWithPrep: string;
}

export interface VerbConjugationRow {
  sighahNo: number;
  sighahLabel: string;
  pronounFa: string;
  madi: string;
  mudari: string;
  amrOrNahy: string;
}

export interface ArabicVerbAnalysis {
  tense:
    | 'madi'
    | 'mudari'
    | 'mudari-majzum'
    | 'mudari-mansub'
    | 'amr'
    | 'nahy'
    | 'mustaqbal';
  tenseLabelFa: string;
  voice: 'active' | 'passive';
  voiceLabelFa: string;
  polarity: 'affirmative' | 'negative';
  sighahNo: number; // 1..14
  sighahLabel: string;
  personLabel: string;
  genderLabel: string;
  numberLabel: string;
  pronounFa: string;
  rootLetters: string;
  babId: ArabicBabId;
  babNameFa: string;
  babFormula: string;
  babMeaningNote: string;
  wazn: string;
  weakType: string;
  conjugationTable: VerbConjugationRow[];
}

export interface ArabicNounAnalysis {
  subtype: string;
  derivationFa: string;
  numberLabel: 'مفرد' | 'مثنی' | 'جمع مذکر سالم' | 'جمع مؤنث سالم' | 'جمع مکسر';
  genderLabel: 'مذکر' | 'مؤنث';
  definiteness: 'معرفه به ال' | 'معرفه به اضافه/ضمیر' | 'نکره / عام';
  caseHint: string;
  singularGuess?: string;
  rootGuess?: string;
}

export interface ArabicWordAnalysis {
  original: string;
  normalized: string;
  category: ArabicWordCategory;
  categoryLabelFa: string;
  prefixes: ArabicPrefixMatch[];
  coreWord: string;
  attachedPronoun: ArabicAttachedPronoun | null;
  translationFa: string;
  alternateMeanings: string[];
  grammaticalRoleHint: string;
  examNotes: string[];
  verb?: ArabicVerbAnalysis;
  noun?: ArabicNounAnalysis;
}

export interface ArabicSentenceRuleHint {
  title: string;
  explanation: string;
  matchedText: string;
}

export interface ArabicExamAnalysisResult {
  inputText: string;
  mode: 'word' | 'sentence';
  examTranslationFa: string;
  literalFlowFa: string;
  words: ArabicWordAnalysis[];
  sentenceRules: ArabicSentenceRuleHint[];
}

export interface ArabicVerbLexiconEntry {
  root: string; // 3 letters normalized without harakat, e.g. 'كتب'
  madiMeaning: string; // 3rd person past stem in Persian, e.g. 'نوشت'
  mudariStem: string; // present stem in Persian, e.g. 'نویس'
  passiveMadi: string; // e.g. 'نوشته شد'
  passiveMudariStem: string; // e.g. 'نوشته شو'
  nounMeaning: string; // e.g. 'نوشتن / کتابت'
  madiPatternVowel?: 'a' | 'i' | 'u'; // فَعَلَ / فَعِلَ / فَعُلَ
  mudariEyeVowel?: 'a' | 'i' | 'u'; // يَفْعَلُ / يَفْعِلُ / يَفْعُلُ
  mazidMeanings?: Partial<Record<ArabicBabId, { madi: string; mudari: string; noun: string }>>;
  weakType?: string;
}

interface SpecialVerbForm {
  madiFa: string;
  mudariStemFa: string;
  amrFa: string;
  passiveMadiFa?: string;
  root: string;
  weakType: string;
  babId: ArabicBabId;
  tense?: 'madi' | 'mudari' | 'amr';
  sighahNo?: number;
  voice?: 'active' | 'passive';
  exactForms?: Record<
    string,
    {
      tense: 'madi' | 'mudari' | 'amr';
      sighahNo: number;
      voice?: 'active' | 'passive';
      meaningOverride?: string;
    }
  >;
}

const HARAKAT_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const SHADDA = '\u0651';
const DAMMA = '\u064F';
const FATHA = '\u064E';
const KASRA = '\u0650';
const SUKUN = '\u0652';

export function stripArabicHarakat(input: string): string {
  return String(input || '').replace(HARAKAT_REGEX, '');
}

export function normalizeArabicText(input: string): string {
  return stripArabicHarakat(input)
    .replace(/ی/g, 'ي')
    .replace(/ى/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/أ|إ|آ|ٱ/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ـ/g, '')
    .trim();
}

function normalizeKeepAlifMaqsura(input: string): string {
  return stripArabicHarakat(input)
    .replace(/ی/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/أ|إ|آ|ٱ/g, 'ا')
    .replace(/ـ/g, '')
    .trim();
}

function normalizeLettersKeepHarakat(input: string): string {
  return String(input || '')
    .replace(/ی/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/ـ/g, '')
    .trim();
}

function cleanTokenEdgePunctuation(token: string): string {
  return token.replace(/^[«»"'((\[{،؛؟.!,:]+|[«»"')\]}،؛؟.!,:]+$/g, '');
}

// ============================================================================
// 1. METADATA FOR ALL 14 SIGHAHS & 9 BABS
// ============================================================================

export const SIGHAH_META: {
  no: number;
  label: string;
  person: string;
  gender: string;
  number: string;
  pronounFa: string;
  persianPastEnding: string;
  persianPresentEnding: string;
  persianNegPrefix?: string;
}[] = [
  {
    no: 1,
    label: 'مفرد مذکر غایب (للغائب)',
    person: 'سوم شخص (غایب)',
    gender: 'مذکر',
    number: 'مفرد',
    pronounFa: 'او (مذکر)',
    persianPastEnding: '',
    persianPresentEnding: 'د',
  },
  {
    no: 2,
    label: 'مثنی مذکر غایب (للغائبَینِ)',
    person: 'سوم شخص (غایب)',
    gender: 'مذکر',
    number: 'مثنی (دوتایی)',
    pronounFa: 'آن دو مرد',
    persianPastEnding: 'ند',
    persianPresentEnding: 'ند',
  },
  {
    no: 3,
    label: 'جمع مذکر غایب (للغائبینَ)',
    person: 'سوم شخص (غایب)',
    gender: 'مذکر',
    number: 'جمع',
    pronounFa: 'آن‌ها (مردان)',
    persianPastEnding: 'ند',
    persianPresentEnding: 'ند',
  },
  {
    no: 4,
    label: 'مفرد مؤنث غایب (للغائبة)',
    person: 'سوم شخص (غایب)',
    gender: 'مؤنث',
    number: 'مفرد',
    pronounFa: 'او (مؤنث)',
    persianPastEnding: '',
    persianPresentEnding: 'د',
  },
  {
    no: 5,
    label: 'مثنی مؤنث غایب (للغائبتَینِ)',
    person: 'سوم شخص (غایب)',
    gender: 'مؤنث',
    number: 'مثنی (دوتایی)',
    pronounFa: 'آن دو زن',
    persianPastEnding: 'ند',
    persianPresentEnding: 'ند',
  },
  {
    no: 6,
    label: 'جمع مؤنث غایب (للغائبات)',
    person: 'سوم شخص (غایب)',
    gender: 'مؤنث',
    number: 'جمع',
    pronounFa: 'آن زنان',
    persianPastEnding: 'ند',
    persianPresentEnding: 'ند',
  },
  {
    no: 7,
    label: 'مفرد مذکر مخاطب (للمخاطَب)',
    person: 'دوم شخص (مخاطب)',
    gender: 'مذکر',
    number: 'مفرد',
    pronounFa: 'تو (مذکر)',
    persianPastEnding: 'ی',
    persianPresentEnding: 'ی',
  },
  {
    no: 8,
    label: 'مثنی مذکر مخاطب (للمخاطَبَینِ)',
    person: 'دوم شخص (مخاطب)',
    gender: 'مذکر',
    number: 'مثنی (دوتایی)',
    pronounFa: 'شما دو مرد',
    persianPastEnding: 'ید',
    persianPresentEnding: 'ید',
  },
  {
    no: 9,
    label: 'جمع مذکر مخاطب (للمخاطَبینَ)',
    person: 'دوم شخص (مخاطب)',
    gender: 'مذکر',
    number: 'جمع',
    pronounFa: 'شما (مردان)',
    persianPastEnding: 'ید',
    persianPresentEnding: 'ید',
  },
  {
    no: 10,
    label: 'مفرد مؤنث مخاطب (للمخاطَبة)',
    person: 'دوم شخص (مخاطب)',
    gender: 'مؤنث',
    number: 'مفرد',
    pronounFa: 'تو (مؤنث)',
    persianPastEnding: 'ی',
    persianPresentEnding: 'ی',
  },
  {
    no: 11,
    label: 'مثنی مؤنث مخاطب (للمخاطَبتَینِ)',
    person: 'دوم شخص (مخاطب)',
    gender: 'مؤنث',
    number: 'مثنی (دوتایی)',
    pronounFa: 'شما دو زن',
    persianPastEnding: 'ید',
    persianPresentEnding: 'ید',
  },
  {
    no: 12,
    label: 'جمع مؤنث مخاطب (للمخاطَبات)',
    person: 'دوم شخص (مخاطب)',
    gender: 'مؤنث',
    number: 'جمع',
    pronounFa: 'شما زنان',
    persianPastEnding: 'ید',
    persianPresentEnding: 'ید',
  },
  {
    no: 13,
    label: 'متکلم وحده (اول شخص مفرد)',
    person: 'اول شخص (متکلم)',
    gender: 'مشترک (مذکر/مؤنث)',
    number: 'مفرد',
    pronounFa: 'من',
    persianPastEnding: 'م',
    persianPresentEnding: 'م',
  },
  {
    no: 14,
    label: 'متکلم مع الغیر (اول شخص جمع)',
    person: 'اول شخص (متکلم)',
    gender: 'مشترک (مذکر/مؤنث)',
    number: 'مثنی و جمع',
    pronounFa: 'ما',
    persianPastEnding: 'یم',
    persianPresentEnding: 'یم',
  },
];

export const BAB_META: Record<
  ArabicBabId,
  {
    nameFa: string;
    formula: string;
    meaningNote: string;
  }
> = {
  mujarrad: {
    nameFa: 'ثلاثی مجرد',
    formula: 'فَعَلَ / یَفعَلُ / اِفعَل',
    meaningNote: 'فعل اصلی سه‌حرفی بدون حرف زائد (دارای معنی پایه ریشه).',
  },
  ifal: {
    nameFa: 'باب إِفعال (ثلاثی مزید)',
    formula: 'أَفعَلَ / یُفعِلُ / أَفعِل / إِفعال',
    meaningNote: 'معمولاً لازم را متعدی می‌کند (ساختن/واداشتن)؛ مضارع با حرف مُضارعه مضموم (یُـ) است.',
  },
  tafil: {
    nameFa: 'باب تَفعیل (ثلاثی مزید)',
    formula: 'فَعَّلَ / یُفَعِّلُ / فَعِّل / تَفعیل',
    meaningNote: 'نشانه آن تشدید عین‌الفعل است؛ برای تکثیر، شدت یا متعدی‌کردن فعل به کار می‌رود.',
  },
  mufaala: {
    nameFa: 'باب مُفاعَلة (ثلاثی مزید)',
    formula: 'فاعَلَ / یُفاعِلُ / فاعِل / مُفاعَلَة',
    meaningNote: 'نشانه آن الف پس از فاءالفعل است؛ معمولاً دلالت بر مشارکت دو طرف دارد.',
  },
  tafaul: {
    nameFa: 'باب تَفَعُّل (ثلاثی مزید)',
    formula: 'تَفَعَّلَ / یَتَفَعَّلُ / تَفَعَّل / تَفَعُّل',
    meaningNote: 'نشانه آن «تَـ» در اول ماضی و تشدید عین‌الفعل است؛ مطاوعه باب تفعیل و پذیرش اثر.',
  },
  tafaaul: {
    nameFa: 'باب تَفاعُل (ثلاثی مزید)',
    formula: 'تَفاعَلَ / یَتَفاعَلُ / تَفاعَل / تَفاعُل',
    meaningNote: 'نشانه آن «تَـ» در ابتدا و الف بعد از حرف اول ریشه است؛ مشارکت چندجانبه یا تظاهر.',
  },
  infial: {
    nameFa: 'باب اِنفِعال (ثلاثی مزید)',
    formula: 'اِنفَعَلَ / یَنفَعِلُ / اِنفَعِل / اِنفِعال',
    meaningNote: 'نشانه آن «اِنـ / یَنـ» است؛ همیشه لازم است و اثرپذیری (مطاوعه) را نشان می‌دهد.',
  },
  iftial: {
    nameFa: 'باب اِفتِعال (ثلاثی مزید)',
    formula: 'اِفتَعَلَ / یَفتَعِلُ / اِفتَعِل / اِفتِعال',
    meaningNote: 'نشانه آن «ت» زائد بین حرف اول و دوم ریشه است؛ برای کوشش، اختیار یا مطاوعه.',
  },
  istifal: {
    nameFa: 'باب اِستِفعال (ثلاثی مزید)',
    formula: 'اِستَفعَلَ / یَستَفعِلُ / اِستَفعِل / اِستِفعال',
    meaningNote: 'نشانه آن «اِستـ / یَستـ» است؛ اغلب معنای طلب و درخواست یا تحول را می‌دهد.',
  },
};

// ============================================================================
// 2. COMPREHENSIVE EXAM LEXICON (VERBS, NOUNS, PARTICLES, PRONOUNS, NUMBERS)
// ============================================================================

export const VERB_LEXICON: ArabicVerbLexiconEntry[] = [
  {
    root: 'كتب',
    madiMeaning: 'نوشت',
    mudariStem: 'نویس',
    passiveMadi: 'نوشته شد',
    passiveMudariStem: 'نوشته شو',
    nounMeaning: 'نوشتن / کتابت',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      mufaala: { madi: 'نامه‌نگاری کرد', mudari: 'نامه‌نگاری کن', noun: 'مکاتبه' },
      iftial: { madi: 'نوشت / نام‌نویسی کرد', mudari: 'نویس', noun: 'اکتتاب' },
    },
  },
  {
    root: 'ذهب',
    madiMeaning: 'رفت',
    mudariStem: 'رو',
    passiveMadi: 'برده شد',
    passiveMudariStem: 'برده شو',
    nounMeaning: 'رفتن',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      ifal: { madi: 'برد / از بین برد', mudari: 'بر', noun: 'اذهاب (از بین بردن)' },
    },
  },
  {
    root: 'علم',
    madiMeaning: 'دانست',
    mudariStem: 'دان',
    passiveMadi: 'دانسته شد',
    passiveMudariStem: 'دانسته شو',
    nounMeaning: 'دانستن / علم',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      ifal: { madi: 'آگاه کرد / خبر داد', mudari: 'آگاه کن', noun: 'اعلام (خبر دادن)' },
      tafil: { madi: 'آموزش داد / یاد داد', mudari: 'آموزش ده', noun: 'تعلیم (آموزش)' },
      tafaul: { madi: 'آموخت / یاد گرفت', mudari: 'آموز', noun: 'تعلّم (یادگیری)' },
      istifal: { madi: 'جویا شد / پرسید', mudari: 'پرس', noun: 'استعلام (پرس‌وجو)' },
    },
  },
  {
    root: 'فعل',
    madiMeaning: 'انجام داد',
    mudariStem: 'انجام ده',
    passiveMadi: 'انجام شد',
    passiveMudariStem: 'انجام شو',
    nounMeaning: 'انجام دادن / کار',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      infial: { madi: 'اثر پذیرفت', mudari: 'اثر پذیر', noun: 'انفعال' },
      tafaaul: { madi: 'برهم‌کنش داشت', mudari: 'تعامل کن', noun: 'تفاعل' },
    },
  },
  {
    root: 'نصر',
    madiMeaning: 'یاری کرد',
    mudariStem: 'یاری کن',
    passiveMadi: 'یاری شد',
    passiveMudariStem: 'یاری شو',
    nounMeaning: 'یاری کردن / پیروزی',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafaaul: { madi: 'همدیگر را یاری کردند', mudari: 'همدیگر را یاری کن', noun: 'تناصر' },
      iftial: { madi: 'پیروز شد / یاری خواست', mudari: 'پیروز شو', noun: 'انتصار (پیروزی)' },
      istifal: { madi: 'یاری خواست', mudari: 'یاری خواه', noun: 'استنصار' },
    },
  },
  {
    root: 'فتح',
    madiMeaning: 'گشود / باز کرد',
    mudariStem: 'گشا',
    passiveMadi: 'گشوده شد',
    passiveMudariStem: 'گشوده شو',
    nounMeaning: 'گشودن / پیروزی',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      iftial: { madi: 'گشایش یافت / افتتاح کرد', mudari: 'افتتاح کن', noun: 'افتتاح' },
      infial: { madi: 'باز شد', mudari: 'باز شو', noun: 'انفتاح' },
    },
  },
  {
    root: 'جلس',
    madiMeaning: 'نشست',
    mudariStem: 'نشین',
    passiveMadi: 'نشانده شد',
    passiveMudariStem: 'نشانده شو',
    nounMeaning: 'نشستن',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      ifal: { madi: 'نشاند', mudari: 'نشان', noun: 'اجلاس' },
      mufaala: { madi: 'هم‌نشینی کرد', mudari: 'هم‌نشینی کن', noun: 'مجالسة' },
    },
  },
  {
    root: 'خرج',
    madiMeaning: 'خارج شد / بیرون آمد',
    mudariStem: 'خارج شو',
    passiveMadi: 'بیرون آورده شد',
    passiveMudariStem: 'بیرون آورده شو',
    nounMeaning: 'خروج / بیرون رفتن',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'خارج کرد / بیرون آورد', mudari: 'خارج کن', noun: 'اخراج' },
      istifal: { madi: 'استخراج کرد / بیرون کشید', mudari: 'استخراج کن', noun: 'استخراج' },
    },
  },
  {
    root: 'دخل',
    madiMeaning: 'وارد شد',
    mudariStem: 'وارد شو',
    passiveMadi: 'وارد کرده شد',
    passiveMudariStem: 'وارد شو',
    nounMeaning: 'دخول / وارد شدن',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'وارد کرد', mudari: 'وارد کن', noun: 'ادخال' },
      tafaul: { madi: 'دخالت کرد', mudari: 'دخالت کن', noun: 'تدخّل' },
    },
  },
  {
    root: 'قرا',
    madiMeaning: 'خواند',
    mudariStem: 'خوان',
    passiveMadi: 'خوانده شد',
    passiveMudariStem: 'خوانده شو',
    nounMeaning: 'خواندن / قرائت',
    mudariEyeVowel: 'a',
    weakType: 'مهموز اللام',
    mazidMeanings: {
      ifal: { madi: 'به خواندن واداشت', mudari: 'بخوانان', noun: 'اقراء' },
      istifal: { madi: 'بررسی و جستجو کرد', mudari: 'بررسی کن', noun: 'استقراء' },
    },
  },
  {
    root: 'سمع',
    madiMeaning: 'شنید',
    mudariStem: 'شنو',
    passiveMadi: 'شنیده شد',
    passiveMudariStem: 'شنیده شو',
    nounMeaning: 'شنیدن',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      ifal: { madi: 'شنواند / به گوش رساند', mudari: 'بشنوان', noun: 'اسماع' },
      iftial: { madi: 'گوش فرا داد', mudari: 'گوش فرا ده', noun: 'استماع (گوش دادن)' },
    },
  },
  {
    root: 'نظر',
    madiMeaning: 'نگاه کرد / نگریست',
    mudariStem: 'نگر',
    passiveMadi: 'نگریسته شد',
    passiveMudariStem: 'نگریسته شو',
    nounMeaning: 'نگریستن / نگاه',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      iftial: { madi: 'منتظر ماند', mudari: 'منتظر بمان', noun: 'انتظار' },
      mufaala: { madi: 'مناظره و گفتگو کرد', mudari: 'مناظره کن', noun: 'مناظره' },
    },
  },
  {
    root: 'فهم',
    madiMeaning: 'فهمید / درک کرد',
    mudariStem: 'فهم',
    passiveMadi: 'فهمیده شد',
    passiveMudariStem: 'فهمیده شو',
    nounMeaning: 'فهمیدن / درک',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      ifal: { madi: 'فهماند', mudari: 'فهمان', noun: 'افهام' },
      tafil: { madi: 'تفهمیم کرد / حالی کرد', mudari: 'تفهمیم کن', noun: 'تفهیم' },
      istifal: { madi: 'جویا شد / پرسید', mudari: 'پرس‌وجو کن', noun: 'استفهام (پرسش)' },
    },
  },
  {
    root: 'درس',
    madiMeaning: 'درس خواند / آموخت',
    mudariStem: 'درس خوان',
    passiveMadi: 'تدریس شد',
    passiveMudariStem: 'خوانده شو',
    nounMeaning: 'درس خواندن',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafil: { madi: 'درس داد / آموزش داد', mudari: 'درس ده', noun: 'تدریس' },
    },
  },
  {
    root: 'عمل',
    madiMeaning: 'عمل کرد / کار کرد',
    mudariStem: 'عمل کن',
    passiveMadi: 'انجام شد',
    passiveMudariStem: 'انجام شو',
    nounMeaning: 'عمل کردن / کار',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      mufaala: { madi: 'رفتار و معامله کرد', mudari: 'معامله کن', noun: 'معامله' },
      istifal: { madi: 'به کار گرفت / استفاده کرد', mudari: 'استفاده کن', noun: 'استعمال (به‌کارگیری)' },
    },
  },
  {
    root: 'شكر',
    madiMeaning: 'سپاسگزاری کرد',
    mudariStem: 'سپاسگزاری کن',
    passiveMadi: 'سپاسگزاری شد',
    passiveMudariStem: 'سپاسگزاری شو',
    nounMeaning: 'سپاس / شکر',
    mudariEyeVowel: 'u',
  },
  {
    root: 'غفر',
    madiMeaning: 'آمرزید / بخشید',
    mudariStem: 'آمرز',
    passiveMadi: 'آمرزیده شد',
    passiveMudariStem: 'آمرزیده شو',
    nounMeaning: 'آمرزش',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      istifal: { madi: 'آمرزش خواست', mudari: 'آمرزش خواه', noun: 'استغفار' },
    },
  },
  {
    root: 'رحم',
    madiMeaning: 'رحم کرد / بخشایید',
    mudariStem: 'رحم کن',
    passiveMadi: 'مورد رحمت قرار گرفت',
    passiveMudariStem: 'مورد رحمت قرار گیر',
    nounMeaning: 'رحمت / مهربانی',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      tafaaul: { madi: 'به هم مهربانی کردند', mudari: 'مهربانی کن', noun: 'تراحم' },
    },
  },
  {
    root: 'ضرب',
    madiMeaning: 'زد / مثال زد',
    mudariStem: 'زن',
    passiveMadi: 'زده شد',
    passiveMudariStem: 'زده شو',
    nounMeaning: 'زدن',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      iftial: { madi: 'مضطرب و پریشان شد', mudari: 'مضطرب شو', noun: 'اضطراب' },
    },
  },
  {
    root: 'حفظ',
    madiMeaning: 'نگهداری کرد / حفظ کرد',
    mudariStem: 'حفظ کن',
    passiveMadi: 'حفظ شد',
    passiveMudariStem: 'حفظ شو',
    nounMeaning: 'حفظ کردن / نگهداری',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      mufaala: { madi: 'مواظبت و محافظت کرد', mudari: 'محافظت کن', noun: 'محافظت' },
      iftial: { madi: 'نگه‌داشت', mudari: 'نگه‌دار', noun: 'احتفاظ' },
    },
  },
  {
    root: 'رجع',
    madiMeaning: 'بازگشت',
    mudariStem: 'بازگرد',
    passiveMadi: 'بازگردانده شد',
    passiveMudariStem: 'بازگردانده شو',
    nounMeaning: 'بازگشتن',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      ifal: { madi: 'برگرداند', mudari: 'برگردان', noun: 'ارجاع' },
      mufaala: { madi: 'مراجعه کرد', mudari: 'مراجعه کن', noun: 'مراجعه' },
      istifal: { madi: 'بازپس خواست', mudari: 'بازپس خواه', noun: 'استرجاع' },
    },
  },
  {
    root: 'سجد',
    madiMeaning: 'سجده کرد',
    mudariStem: 'سجده کن',
    passiveMadi: 'سجده کرده شد',
    passiveMudariStem: 'سجده شو',
    nounMeaning: 'سجده کردن',
    mudariEyeVowel: 'u',
  },
  {
    root: 'عبد',
    madiMeaning: 'پرستش کرد / بندگی کرد',
    mudariStem: 'پرست',
    passiveMadi: 'پرستیده شد',
    passiveMudariStem: 'پرستیده شو',
    nounMeaning: 'پرستش / عبادت',
    mudariEyeVowel: 'u',
  },
  {
    root: 'خلق',
    madiMeaning: 'آفرید',
    mudariStem: 'آفرین',
    passiveMadi: 'آفریده شد',
    passiveMudariStem: 'آفریده شو',
    nounMeaning: 'آفرینش',
    mudariEyeVowel: 'u',
  },
  {
    root: 'رزق',
    madiMeaning: 'روزی داد',
    mudariStem: 'روزی ده',
    passiveMadi: 'روزی داده شد',
    passiveMudariStem: 'روزی داده شو',
    nounMeaning: 'روزی دادن',
    mudariEyeVowel: 'u',
  },
  {
    root: 'صبر',
    madiMeaning: 'صبر کرد / شکیبایی ورزید',
    mudariStem: 'صبر کن',
    passiveMadi: 'صبر کرده شد',
    passiveMudariStem: 'شکیبایی شو',
    nounMeaning: 'صبر / شکیبایی',
    mudariEyeVowel: 'i',
  },
  {
    root: 'صدق',
    madiMeaning: 'راست گفت',
    mudariStem: 'راست گو',
    passiveMadi: 'تصدیق شد',
    passiveMudariStem: 'راست انگاشته شو',
    nounMeaning: 'راستگویی / صدق',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafil: { madi: 'تصدیق و باور کرد', mudari: 'تصدیق کن', noun: 'تصدیق' },
      tafaul: { madi: 'صدقه داد', mudari: 'صدقه ده', noun: 'تصدّق' },
    },
  },
  {
    root: 'كذب',
    madiMeaning: 'دروغ گفت',
    mudariStem: 'دروغ گو',
    passiveMadi: 'تکذیب شد',
    passiveMudariStem: 'دروغ انگاشته شو',
    nounMeaning: 'دروغگویی',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      tafil: { madi: 'تکذیب کرد / دروغ شمرد', mudari: 'تکذیب کن', noun: 'تکذیب' },
    },
  },
  {
    root: 'حزن',
    madiMeaning: 'اندوهگین شد',
    mudariStem: 'اندوهگین شو',
    passiveMadi: 'اندوهگین کرده شد',
    passiveMudariStem: 'غمگین شو',
    nounMeaning: 'اندوه / غم',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      ifal: { madi: 'اندوهگین کرد', mudari: 'غمگین کن', noun: 'احزان' },
    },
  },
  {
    root: 'فرح',
    madiMeaning: 'شاد شد',
    mudariStem: 'شاد شو',
    passiveMadi: 'شاد کرده شد',
    passiveMudariStem: 'شاد شو',
    nounMeaning: 'شادی',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      tafil: { madi: 'شادمان کرد', mudari: 'شاد کن', noun: 'تفریح' },
    },
  },
  {
    root: 'لعب',
    madiMeaning: 'بازی کرد',
    mudariStem: 'بازی کن',
    passiveMadi: 'بازی شد',
    passiveMudariStem: 'بازی شو',
    nounMeaning: 'بازی کردن',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'شرب',
    madiMeaning: 'نوشید',
    mudariStem: 'نوش',
    passiveMadi: 'نوشیده شد',
    passiveMudariStem: 'نوشیده شو',
    nounMeaning: 'نوشیدن',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'اكل',
    madiMeaning: 'خورد',
    mudariStem: 'خور',
    passiveMadi: 'خورده شد',
    passiveMudariStem: 'خورده شو',
    nounMeaning: 'خوردن',
    mudariEyeVowel: 'u',
    weakType: 'مهموز الفاء',
  },
  {
    root: 'اخذ',
    madiMeaning: 'گرفت / برداشت',
    mudariStem: 'گیر',
    passiveMadi: 'گرفته شد',
    passiveMudariStem: 'گرفته شو',
    nounMeaning: 'گرفتن',
    mudariEyeVowel: 'u',
    weakType: 'مهموز الفاء',
  },
  {
    root: 'امر',
    madiMeaning: 'فرمان داد / امر کرد',
    mudariStem: 'فرمان ده',
    passiveMadi: 'فرمان داده شد',
    passiveMudariStem: 'دستور داده شو',
    nounMeaning: 'فرمان / دستور',
    mudariEyeVowel: 'u',
    weakType: 'مهموز الفاء',
  },
  {
    root: 'سال',
    madiMeaning: 'پرسید / درخواست کرد',
    mudariStem: 'پرس',
    passiveMadi: 'پرسیده شد',
    passiveMudariStem: 'پرسیده شو',
    nounMeaning: 'پرسیدن / سؤال',
    mudariEyeVowel: 'a',
    weakType: 'مهموز العین',
  },
  {
    root: 'جمع',
    madiMeaning: 'گرد آورد / جمع کرد',
    mudariStem: 'جمع کن',
    passiveMadi: 'جمع شد',
    passiveMudariStem: 'جمع شو',
    nounMeaning: 'جمع کردن',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      iftial: { madi: 'جمع شد / گرد هم آمد', mudari: 'گرد هم آی', noun: 'اجتماع' },
    },
  },
  {
    root: 'كسب',
    madiMeaning: 'به دست آورد',
    mudariStem: 'به دست آور',
    passiveMadi: 'کسب شد',
    passiveMudariStem: 'کسب شو',
    nounMeaning: 'کسب / به دست آوردن',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      iftial: { madi: 'کسب کرد', mudari: 'کسب کن', noun: 'اکتساب' },
    },
  },
  {
    root: 'بعث',
    madiMeaning: 'برانگیخت / فرستاد',
    mudariStem: 'فرست',
    passiveMadi: 'برانگیخته شد',
    passiveMudariStem: 'برانگیخته شو',
    nounMeaning: 'برانگیختن / بعثت',
    mudariEyeVowel: 'a',
  },
  {
    root: 'ترك',
    madiMeaning: 'رها کرد / ترک کرد',
    mudariStem: 'رها کن',
    passiveMadi: 'رها شد',
    passiveMudariStem: 'رها شو',
    nounMeaning: 'ترک / رها کردن',
    mudariEyeVowel: 'u',
  },
  {
    root: 'قتل',
    madiMeaning: 'کشت',
    mudariStem: 'کش',
    passiveMadi: 'کشته شد',
    passiveMudariStem: 'کشته شو',
    nounMeaning: 'کشتن',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      mufaala: { madi: 'جنگید / نبرد کرد', mudari: 'جنگ کن', noun: 'مقاتله / قتال' },
    },
  },
  {
    root: 'حكم',
    madiMeaning: 'حکم کرد / داوری کرد',
    mudariStem: 'داوری کن',
    passiveMadi: 'حکم شد',
    passiveMudariStem: 'حکم شو',
    nounMeaning: 'حکم / داوری',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafaul: { madi: 'تسلط یافت / کنترل کرد', mudari: 'کنترل کن', noun: 'تحکّم' },
    },
  },
  {
    root: 'شعر',
    madiMeaning: 'احساس کرد / پی برد',
    mudariStem: 'احساس کن',
    passiveMadi: 'احساس شد',
    passiveMudariStem: 'احساس شو',
    nounMeaning: 'شعور / درک',
    mudariEyeVowel: 'u',
  },
  {
    root: 'ذكر',
    madiMeaning: 'یاد کرد / به خاطر آورد',
    mudariStem: 'یاد کن',
    passiveMadi: 'یاد شد',
    passiveMudariStem: 'یاد شو',
    nounMeaning: 'یاد / ذکر',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafaul: { madi: 'به یاد آورد', mudari: 'به یاد آور', noun: 'تذکّر' },
      mufaala: { madi: 'مرور و گفتگو کرد', mudari: 'مرور کن', noun: 'مذاکره' },
    },
  },
  {
    root: 'عرف',
    madiMeaning: 'شناخت',
    mudariStem: 'شناس',
    passiveMadi: 'شناخته شد',
    passiveMudariStem: 'شناخته شو',
    nounMeaning: 'شناخت / معرفت',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      tafaaul: { madi: 'با هم آشنا شدند', mudari: 'آشنا شو', noun: 'تعارف (آشنایی)' },
      iftial: { madi: 'اعتراف کرد', mudari: 'اعتراف کن', noun: 'اعتراف' },
    },
  },
  {
    root: 'نزل',
    madiMeaning: 'فرود آمد / پایین آمد',
    mudariStem: 'فرود آی',
    passiveMadi: 'نازل شد',
    passiveMudariStem: 'فرود آورده شو',
    nounMeaning: 'نزول / فرود',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      ifal: { madi: 'نازل کرد / پایین آورد', mudari: 'نازل کن', noun: 'انزال' },
      tafil: { madi: 'به تدریج نازل کرد', mudari: 'نازل کن', noun: 'تنزیل' },
    },
  },
  {
    root: 'صعد',
    madiMeaning: 'بالا رفت',
    mudariStem: 'بالا رو',
    passiveMadi: 'بالا برده شد',
    passiveMudariStem: 'بالا برده شو',
    nounMeaning: 'صعود / بالا رفتن',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'كرم',
    madiMeaning: 'بزرگوار شد',
    mudariStem: 'بزرگوار باش',
    passiveMadi: 'گرامی داشته شد',
    passiveMudariStem: 'گرامی داشته شو',
    nounMeaning: 'کرم / بزرگواری',
    madiPatternVowel: 'u',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'گرامی داشت / اکرام کرد', mudari: 'گرامی دار', noun: 'اکرام' },
      tafil: { madi: 'بزرگداشت به جا آورد', mudari: 'تکریم کن', noun: 'تکریم' },
    },
  },
  {
    root: 'حسن',
    madiMeaning: 'نیکو شد',
    mudariStem: 'نیکو شو',
    passiveMadi: 'نیکو شمرده شد',
    passiveMudariStem: 'نیکو شو',
    nounMeaning: 'نیکی / حسن',
    madiPatternVowel: 'u',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'نیکی کرد', mudari: 'نیکی کن', noun: 'احسان' },
      tafil: { madi: 'بهبود بخشید', mudari: 'بهبود بخش', noun: 'تحسین' },
      istifal: { madi: 'نیکو شمرد / پسندید', mudari: 'پسند', noun: 'استحسان' },
    },
  },
  {
    root: 'سلم',
    madiMeaning: 'سالم ماند',
    mudariStem: 'سالم بمان',
    passiveMadi: 'تحویل داده شد',
    passiveMudariStem: 'سالم شو',
    nounMeaning: 'سلامت',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      ifal: { madi: 'تسلیم شد / اسلام آورد', mudari: 'تسلیم شو', noun: 'اسلام' },
      tafil: { madi: 'سلام کرد / تحویل داد', mudari: 'سلام کن', noun: 'تسلیم' },
      iftial: { madi: 'تحویل گرفت', mudari: 'دریافت کن', noun: 'استلام' },
    },
  },
  {
    root: 'جعل',
    madiMeaning: 'قرار داد / ساخت',
    mudariStem: 'قرار ده',
    passiveMadi: 'قرار داده شد',
    passiveMudariStem: 'قرار داده شو',
    nounMeaning: 'قرار دادن',
    mudariEyeVowel: 'a',
  },
  {
    root: 'رفع',
    madiMeaning: 'بالا برد / برداشت',
    mudariStem: 'بالا بر',
    passiveMadi: 'بالا برده شد',
    passiveMudariStem: 'بالا برده شو',
    nounMeaning: 'بلند کردن / رفع',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      iftial: { madi: 'بالا رفت / اوج گرفت', mudari: 'بالا رو', noun: 'ارتفاع' },
    },
  },
  {
    root: 'طلب',
    madiMeaning: 'خواست / طلب کرد',
    mudariStem: 'خواه',
    passiveMadi: 'خواسته شد',
    passiveMudariStem: 'خواسته شو',
    nounMeaning: 'درخواست / طلب',
    mudariEyeVowel: 'u',
  },
  {
    root: 'بحث',
    madiMeaning: 'جستجو کرد / پژوهش کرد',
    mudariStem: 'جستجو کن',
    passiveMadi: 'بررسی شد',
    passiveMudariStem: 'بررسی شو',
    nounMeaning: 'پژوهش / جستجو',
    mudariEyeVowel: 'a',
  },
  {
    root: 'رسم',
    madiMeaning: 'کشید / نقاشی کرد',
    mudariStem: 'کش',
    passiveMadi: 'کشیده شد',
    passiveMudariStem: 'کشیده شو',
    nounMeaning: 'کشیدن / رسم',
    mudariEyeVowel: 'u',
  },
  {
    root: 'طبخ',
    madiMeaning: 'پخت',
    mudariStem: 'پز',
    passiveMadi: 'پخته شد',
    passiveMudariStem: 'پخته شو',
    nounMeaning: 'پختن',
    mudariEyeVowel: 'u',
  },
  {
    root: 'غسل',
    madiMeaning: 'شست',
    mudariStem: 'شوی',
    passiveMadi: 'شسته شد',
    passiveMudariStem: 'شسته شو',
    nounMeaning: 'شستن',
    mudariEyeVowel: 'i',
  },
  {
    root: 'لبس',
    madiMeaning: 'پوشید',
    mudariStem: 'پوش',
    passiveMadi: 'پوشیده شد',
    passiveMudariStem: 'پوشیده شو',
    nounMeaning: 'پوشیدن',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'ركب',
    madiMeaning: 'سوار شد',
    mudariStem: 'سوار شو',
    passiveMadi: 'سوار کرده شد',
    passiveMudariStem: 'سوار شو',
    nounMeaning: 'سوار شدن',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'ضحك',
    madiMeaning: 'خندید',
    mudariStem: 'خند',
    passiveMadi: 'خندیده شد',
    passiveMudariStem: 'خندیده شو',
    nounMeaning: 'خندیدن',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'حسب',
    madiMeaning: 'شمرد / گمان کرد',
    mudariStem: 'شمار',
    passiveMadi: 'شمرده شد',
    passiveMudariStem: 'شمرده شو',
    nounMeaning: 'شمارش / حساب',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      mufaala: { madi: 'حسابرسی و بررسی کرد', mudari: 'حسابرسی کن', noun: 'محاسبه' },
    },
  },
  {
    root: 'كمل',
    madiMeaning: 'کامل شد',
    mudariStem: 'کامل شو',
    passiveMadi: 'تکمیل شد',
    passiveMudariStem: 'کامل شو',
    nounMeaning: 'کمال',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'کامل کرد / به پایان رساند', mudari: 'کامل کن', noun: 'اکمال' },
      tafil: { madi: 'تکمیل کرد', mudari: 'تکمیل کن', noun: 'تکمیل' },
    },
  },
  {
    root: 'نجح',
    madiMeaning: 'موفق شد / قبول شد',
    mudariStem: 'موفق شو',
    passiveMadi: 'موفق کرده شد',
    passiveMudariStem: 'موفق شو',
    nounMeaning: 'موفقیت / پیروزی',
    mudariEyeVowel: 'a',
  },
  {
    root: 'فشل',
    madiMeaning: 'شکست خورد / ناکام ماند',
    mudariStem: 'ناکام بمان',
    passiveMadi: 'خنثی شد',
    passiveMudariStem: 'ناکام شو',
    nounMeaning: 'شکست / ناکامی',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'جهد',
    madiMeaning: 'کوشش کرد',
    mudariStem: 'کوشش کن',
    passiveMadi: 'به زحمت افتاد',
    passiveMudariStem: 'کوشیده شو',
    nounMeaning: 'کوشش / تلاش',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      iftial: { madi: 'تلاش و کوشش کرد', mudari: 'تلاش کن', noun: 'اجتهاد (تلاش)' },
      mufaala: { madi: 'مبارزه و جهاد کرد', mudari: 'مبارزه کن', noun: 'مجاهده / جهاد' },
    },
  },
  {
    root: 'صنع',
    madiMeaning: 'ساخت / تولید کرد',
    mudariStem: 'ساز',
    passiveMadi: 'ساخته شد',
    passiveMudariStem: 'ساخته شو',
    nounMeaning: 'ساختن / صنعت',
    mudariEyeVowel: 'a',
  },
  {
    root: 'زرع',
    madiMeaning: 'کاشت / زراعت کرد',
    mudariStem: 'کار',
    passiveMadi: 'کاشته شد',
    passiveMudariStem: 'کاشته شو',
    nounMeaning: 'کاشتن / زراعت',
    mudariEyeVowel: 'a',
  },
  {
    root: 'حصد',
    madiMeaning: 'درو کرد',
    mudariStem: 'درو کن',
    passiveMadi: 'درو شد',
    passiveMudariStem: 'درو شو',
    nounMeaning: 'درو کردن',
    mudariEyeVowel: 'u',
  },
  {
    root: 'نفع',
    madiMeaning: 'سود رساند',
    mudariStem: 'سود رسان',
    passiveMadi: 'بهره‌مند شد',
    passiveMudariStem: 'سود برده شو',
    nounMeaning: 'سود / فایده',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      iftial: { madi: 'سود برد / بهره‌مند شد', mudari: 'سود ببر', noun: 'انتفاع' },
    },
  },
  {
    root: 'قدر',
    madiMeaning: 'توانست / اندازه گرفت',
    mudariStem: 'توان',
    passiveMadi: 'تقدیر شد',
    passiveMudariStem: 'ارزیابی شو',
    nounMeaning: 'توانایی / اندازه',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      tafil: { madi: 'قدردانی کرد / برآورد کرد', mudari: 'قدردانی کن', noun: 'تقدیر' },
    },
  },
  {
    root: 'عبر',
    madiMeaning: 'گذشت / عبور کرد',
    mudariStem: 'گذر',
    passiveMadi: 'عبور داده شد',
    passiveMudariStem: 'عبور شو',
    nounMeaning: 'عبور / گذر',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafil: { madi: 'تعبیر کرد / بیان کرد', mudari: 'بیان کن', noun: 'تعبیر' },
      iftial: { madi: 'پند گرفت / معتبر شمرد', mudari: 'پند گیر', noun: 'اعتبار' },
    },
  },
  {
    root: 'شهد',
    madiMeaning: 'شهادت داد / دید',
    mudariStem: 'شهادت ده',
    passiveMadi: 'مشاهده شد',
    passiveMudariStem: 'دیده شو',
    nounMeaning: 'گواهی / شهادت',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      mufaala: { madi: 'دید / مشاهده کرد', mudari: 'مشاهده کن', noun: 'مشاهده' },
      istifal: { madi: 'گواه گرفت / استناد کرد', mudari: 'استناد کن', noun: 'استشهاد' },
    },
  },
  {
    root: 'عون',
    madiMeaning: 'یاری کرد',
    mudariStem: 'یاری کن',
    passiveMadi: 'یاری شد',
    passiveMudariStem: 'یاری شو',
    nounMeaning: 'یاری / کمک',
    mazidMeanings: {
      mufaala: { madi: 'کمک و همکاری کرد', mudari: 'کمک کن', noun: 'معاونت' },
      tafaaul: { madi: 'همکاری کرد', mudari: 'همکاری کن', noun: 'تعاون (همکاری)' },
      istifal: { madi: 'یاری خواست', mudari: 'یاری خواه', noun: 'استعانت (یاری خواستن)' },
    },
  },
  {
    root: 'بدا',
    madiMeaning: 'آغاز کرد / شروع کرد',
    mudariStem: 'آغاز کن',
    passiveMadi: 'آغاز شد',
    passiveMudariStem: 'آغاز شو',
    nounMeaning: 'آغاز / شروع',
    mudariEyeVowel: 'a',
    weakType: 'مهموز اللام',
    mazidMeanings: {
      iftial: { madi: 'شروع کرد / ابتدا نمود', mudari: 'شروع کن', noun: 'ابتدا' },
    },
  },
  {
    root: 'كشف',
    madiMeaning: 'کشف کرد / آشکار ساخت',
    mudariStem: 'کشف کن',
    passiveMadi: 'کشف شد',
    passiveMudariStem: 'کشف شو',
    nounMeaning: 'کشف',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      iftial: { madi: 'کشف کرد / پی برد', mudari: 'کشف کن', noun: 'اکتشاف' },
      infial: { madi: 'آشکار شد / کنار رفت', mudari: 'آشکار شو', noun: 'انکشاف' },
    },
  },
  {
    root: 'كسر',
    madiMeaning: 'شکست',
    mudariStem: 'شکن',
    passiveMadi: 'شکسته شد',
    passiveMudariStem: 'شکسته شو',
    nounMeaning: 'شکستن',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      infial: { madi: 'شکسته شد', mudari: 'شکسته شو', noun: 'انکسار' },
    },
  },
  {
    root: 'نظم',
    madiMeaning: 'مرتب کرد / به نظم درآورد',
    mudariStem: 'مرتب کن',
    passiveMadi: 'مرتب شد',
    passiveMudariStem: 'مرتب شو',
    nounMeaning: 'نظم',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      tafil: { madi: 'تنظیم و ساماندهی کرد', mudari: 'تنظیم کن', noun: 'تنظیم' },
    },
  },
  {
    root: 'رسل',
    madiMeaning: 'فرستاد',
    mudariStem: 'فرست',
    passiveMadi: 'فرستاده شد',
    passiveMudariStem: 'فرستاده شو',
    nounMeaning: 'فرستادن',
    mazidMeanings: {
      ifal: { madi: 'فرستاد / ارسال کرد', mudari: 'فرست', noun: 'ارسال' },
    },
  },
  {
    root: 'قبل',
    madiMeaning: 'پذیرفت / قبول کرد',
    mudariStem: 'پذیر',
    passiveMadi: 'پذیرفته شد',
    passiveMudariStem: 'پذیرفته شو',
    nounMeaning: 'پذیرفتن / قبول',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      ifal: { madi: 'رو آورد / نزدیک شد', mudari: 'رو آور', noun: 'اقبال' },
      mufaala: { madi: 'ملاقات و روبه‌رو شد', mudari: 'ملاقات کن', noun: 'مقابله' },
      tafaul: { madi: 'پذیرفت', mudari: 'پذیر', noun: 'تقبّل' },
      istifal: { madi: 'استقبال کرد / پیشواز رفت', mudari: 'استقبال کن', noun: 'استقبال' },
    },
  },
  {
    root: 'ثمر',
    madiMeaning: 'میوه داد',
    mudariStem: 'میوه ده',
    passiveMadi: 'بهره‌برداری شد',
    passiveMudariStem: 'ثمر ده',
    nounMeaning: 'ثمره / میوه',
    mazidMeanings: {
      ifal: { madi: 'ثمر داد / به نتیجه رسید', mudari: 'ثمر ده', noun: 'اثمار' },
      istifal: { madi: 'بهره‌برداری و سرمایه‌گذاری کرد', mudari: 'بهره‌برداری کن', noun: 'استثمار' },
    },
  },
  {
    root: 'نقل',
    madiMeaning: 'نقل و جابه‌جا کرد',
    mudariStem: 'منتقل کن',
    passiveMadi: 'نقل شد',
    passiveMudariStem: 'منتقل شو',
    nounMeaning: 'انتقال',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      iftial: { madi: 'منتقل شد', mudari: 'منتقل شو', noun: 'انتقال' },
    },
  },
  {
    root: 'عظم',
    madiMeaning: 'بزرگ شد',
    mudariStem: 'بزرگ شو',
    passiveMadi: 'بزرگ داشته شد',
    passiveMudariStem: 'بزرگ شو',
    nounMeaning: 'بزرگی / عظمت',
    madiPatternVowel: 'u',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafil: { madi: 'بزرگداشت و تعظیم کرد', mudari: 'بزرگ دار', noun: 'تعظیم' },
    },
  },
  {
    root: 'طهر',
    madiMeaning: 'پاک شد',
    mudariStem: 'پاک شو',
    passiveMadi: 'پاک کرده شد',
    passiveMudariStem: 'پاک شو',
    nounMeaning: 'پاکی',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafil: { madi: 'پاک کرد / تطهیر نمود', mudari: 'پاک کن', noun: 'تطهیر' },
      tafaul: { madi: 'پاک و پاکیزه شد', mudari: 'پاک شو', noun: 'تطهّر' },
    },
  },
  {
    root: 'كبر',
    madiMeaning: 'بزرگ شد',
    mudariStem: 'بزرگ شو',
    passiveMadi: 'بزرگ شمرده شد',
    passiveMudariStem: 'بزرگ شو',
    nounMeaning: 'بزرگی',
    madiPatternVowel: 'u',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafaul: { madi: 'تکبّر و خودبزرگ‌بینی کرد', mudari: 'تکبر ورز', noun: 'تکبّر' },
      istifal: { madi: 'بزرگ شمرد / تکبر ورزید', mudari: 'بزرگ شمار', noun: 'استکبار' },
    },
  },
  {
    root: 'صغر',
    madiMeaning: 'کوچک شد',
    mudariStem: 'کوچک شو',
    passiveMadi: 'کوچک شمرده شد',
    passiveMudariStem: 'کوچک شو',
    nounMeaning: 'کوچکی',
    madiPatternVowel: 'u',
    mudariEyeVowel: 'u',
  },
  {
    root: 'نبت',
    madiMeaning: 'رویید',
    mudariStem: 'روی',
    passiveMadi: 'رویانده شد',
    passiveMudariStem: 'رویانده شو',
    nounMeaning: 'روییدن',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'رویاند', mudari: 'رویان', noun: 'انبات' },
    },
  },
  {
    root: 'ثبت',
    madiMeaning: 'پایدار ماند / ثبت شد',
    mudariStem: 'پایدار بمان',
    passiveMadi: 'ثبت شد',
    passiveMudariStem: 'ثبت شو',
    nounMeaning: 'ثبات',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'ثابت کرد', mudari: 'ثابت کن', noun: 'اثبات' },
      tafil: { madi: 'استوار کرد / ثبت کرد', mudari: 'ثبت کن', noun: 'تثبیت' },
    },
  },
  {
    root: 'جهل',
    madiMeaning: 'نادان بود / ندانست',
    mudariStem: 'ندان',
    passiveMadi: 'نادیده گرفته شد',
    passiveMudariStem: 'ندانسته شو',
    nounMeaning: 'نادانی / جهل',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      tafaaul: { madi: 'نادیده گرفت / خود را به نادانی زد', mudari: 'نادیده گیر', noun: 'تجاهل' },
    },
  },
  {
    root: 'حول',
    madiMeaning: 'تغییر یافت',
    mudariStem: 'دگرگون شو',
    passiveMadi: 'دگرگون شد',
    passiveMudariStem: 'تبدیل شو',
    nounMeaning: 'دگرگونی',
    mazidMeanings: {
      mufaala: { madi: 'تلاش و کوشش کرد', mudari: 'تلاش کن', noun: 'محاوله' },
      tafaul: { madi: 'تبدیل شد / دگرگون گشت', mudari: 'تبدیل شو', noun: 'تحوّل' },
    },
  },
  {
    root: 'سفر',
    madiMeaning: 'سفر کرد / آشکار ساخت',
    mudariStem: 'سفر کن',
    passiveMadi: 'آشکار شد',
    passiveMudariStem: 'آشکار شو',
    nounMeaning: 'سفر',
    mazidMeanings: {
      mufaala: { madi: 'سفر کرد / به مسافرت رفت', mudari: 'سفر کن', noun: 'مسافرت' },
    },
  },
  {
    root: 'فكر',
    madiMeaning: 'اندیشید / فکر کرد',
    mudariStem: 'اندیش',
    passiveMadi: 'اندیشیده شد',
    passiveMudariStem: 'اندیشیده شو',
    nounMeaning: 'فکر / اندیشه',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      tafaul: { madi: 'اندیشید / تفکر کرد', mudari: 'تفکر کن', noun: 'تفکّر' },
    },
  },
  {
    root: 'صلح',
    madiMeaning: 'شایسته شد / اصلاح شد',
    mudariStem: 'شایسته باش',
    passiveMadi: 'اصلاح شد',
    passiveMudariStem: 'اصلاح شو',
    nounMeaning: 'صلاح / شایستگی',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'اصلاح کرد / درست کرد', mudari: 'اصلاح کن', noun: 'اصلاح' },
    },
  },
  {
    root: 'فسد',
    madiMeaning: 'تباه شد / فاسد شد',
    mudariStem: 'تباه شو',
    passiveMadi: 'تباه کرده شد',
    passiveMudariStem: 'تباه شو',
    nounMeaning: 'فساد / تباهی',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'تباه و فاسد کرد', mudari: 'فساد کن', noun: 'افساد' },
    },
  },
  {
    root: 'ظلم',
    madiMeaning: 'ستم کرد',
    mudariStem: 'ستم کن',
    passiveMadi: 'مورد ستم قرار گرفت',
    passiveMudariStem: 'ستم دیده شو',
    nounMeaning: 'ستم / ظلم',
    mudariEyeVowel: 'i',
  },
  {
    root: 'عدل',
    madiMeaning: 'عدالت ورزید',
    mudariStem: 'عدالت ورز',
    passiveMadi: 'تعدیل شد',
    passiveMudariStem: 'متعادل شو',
    nounMeaning: 'عدالت / داد',
    mudariEyeVowel: 'i',
  },
  {
    root: 'خلص',
    madiMeaning: 'خالص شد / رهایی یافت',
    mudariStem: 'خالص شو',
    passiveMadi: 'رهایی یافت',
    passiveMudariStem: 'خلاص شو',
    nounMeaning: 'اخلاص / رهایی',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'خالص گردانید / اخلاص ورزید', mudari: 'اخلاص ورز', noun: 'اخلاص' },
      tafaul: { madi: 'رهایی یافت / خلاص شد', mudari: 'رهایی یاب', noun: 'تخلّص' },
    },
  },
  {
    root: 'قرب',
    madiMeaning: 'نزدیک شد',
    mudariStem: 'نزدیک شو',
    passiveMadi: 'نزدیک کرده شد',
    passiveMudariStem: 'نزدیک شو',
    nounMeaning: 'نزدیکی',
    madiPatternVowel: 'u',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      tafaul: { madi: 'تقرب و نزدیکی جست', mudari: 'نزدیک شو', noun: 'تقرّب' },
      iftial: { madi: 'نزدیک شد', mudari: 'نزدیک شو', noun: 'اقتراب' },
    },
  },
  {
    root: 'بعد',
    madiMeaning: 'دور شد',
    mudariStem: 'دور شو',
    passiveMadi: 'دور کرده شد',
    passiveMudariStem: 'دور شو',
    nounMeaning: 'دوری',
    madiPatternVowel: 'u',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'دور کرد', mudari: 'دور کن', noun: 'ابعاد' },
      iftial: { madi: 'دور شد / دوری گزید', mudari: 'دوری گزین', noun: 'ابتعاد' },
    },
  },
  {
    root: 'سكن',
    madiMeaning: 'ساکن شد / آرام گرفت',
    mudariStem: 'ساکن شو',
    passiveMadi: 'اسکان داده شد',
    passiveMudariStem: 'اسکان یاب',
    nounMeaning: 'سکونت / آرامش',
    mudariEyeVowel: 'u',
  },
  {
    root: 'حضر',
    madiMeaning: 'حاضر شد / آمد',
    mudariStem: 'حاضر شو',
    passiveMadi: 'حاضر کرده شد',
    passiveMudariStem: 'آماده شو',
    nounMeaning: 'حضور',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      ifal: { madi: 'حاضر کرد / آورد', mudari: 'بیاور', noun: 'احضار' },
    },
  },
  {
    root: 'غيب',
    madiMeaning: 'غایب شد / پنهان شد',
    mudariStem: 'غایب شو',
    passiveMadi: 'پنهان شد',
    passiveMudariStem: 'پنهان شو',
    nounMeaning: 'غیبت / پنهانی',
  },
  {
    root: 'رغب',
    madiMeaning: 'مایل شد / دوست داشت',
    mudariStem: 'تمایل داشته باش',
    passiveMadi: 'ترغیب شد',
    passiveMudariStem: 'تشویق شو',
    nounMeaning: 'رغبت / میل',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'نصح',
    madiMeaning: 'پند داد / نصیحت کرد',
    mudariStem: 'نصیحت کن',
    passiveMadi: 'نصیحت شد',
    passiveMudariStem: 'پند داده شو',
    nounMeaning: 'پند / نصیحت',
    mudariEyeVowel: 'a',
  },
  {
    root: 'شرح',
    madiMeaning: 'توضیح داد / گشود',
    mudariStem: 'توضیح ده',
    passiveMadi: 'توضیح داده شد',
    passiveMudariStem: 'توضیح داده شو',
    nounMeaning: 'توضیح / شرح',
    mudariEyeVowel: 'a',
  },
  {
    root: 'غضب',
    madiMeaning: 'خشمگین شد',
    mudariStem: 'خشمگین شو',
    passiveMadi: 'مورد خشم قرار گرفت',
    passiveMudariStem: 'خشم گرفته شو',
    nounMeaning: 'خشم / غضب',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'سبح',
    madiMeaning: 'تسبیح گفت / شنا کرد',
    mudariStem: 'تسبیح گو / شنا کن',
    passiveMadi: 'تسبیح گفته شد',
    passiveMudariStem: 'تسبیح گفته شو',
    nounMeaning: 'تسبیح / شنا',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      tafil: { madi: 'تسبیح و ستایش کرد', mudari: 'تسبیح گو', noun: 'تسبیح' },
    },
  },
  {
    root: 'حمد',
    madiMeaning: 'ستایش کرد',
    mudariStem: 'ستایش کن',
    passiveMadi: 'ستوده شد',
    passiveMudariStem: 'ستوده شو',
    nounMeaning: 'ستایش / حمد',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'تعب',
    madiMeaning: 'خسته شد',
    mudariStem: 'خسته شو',
    passiveMadi: 'خسته کرده شد',
    passiveMudariStem: 'خسته شو',
    nounMeaning: 'خستگی',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'مرض',
    madiMeaning: 'بیمار شد',
    mudariStem: 'بیمار شو',
    passiveMadi: 'بیمار شد',
    passiveMudariStem: 'بیمار شو',
    nounMeaning: 'بیماری',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'خسر',
    madiMeaning: 'زیان دید',
    mudariStem: 'زیان بین',
    passiveMadi: 'زیان دیده شد',
    passiveMudariStem: 'زیان بین',
    nounMeaning: 'زیان / خسران',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'ربح',
    madiMeaning: 'سود برد',
    mudariStem: 'سود ببر',
    passiveMadi: 'سود برده شد',
    passiveMudariStem: 'سود برده شو',
    nounMeaning: 'سود / بهره',
    madiPatternVowel: 'i',
    mudariEyeVowel: 'a',
  },
  {
    root: 'خدم',
    madiMeaning: 'خدمت کرد',
    mudariStem: 'خدمت کن',
    passiveMadi: 'خدمت شد',
    passiveMudariStem: 'خدمت شو',
    nounMeaning: 'خدمت',
    mudariEyeVowel: 'u',
    mazidMeanings: {
      istifal: { madi: 'استخدام کرد / به کار گرفت', mudari: 'به‌کار گیر', noun: 'استخدام' },
    },
  },
  {
    root: 'ملك',
    madiMeaning: 'دارا شد / مالک شد',
    mudariStem: 'دارا باش',
    passiveMadi: 'تصاحب شد',
    passiveMudariStem: 'تملک شو',
    nounMeaning: 'مالکیت / پادشاهی',
    mudariEyeVowel: 'i',
    mazidMeanings: {
      iftial: { madi: 'مالک شد / به دست آورد', mudari: 'به دست آور', noun: 'امتلاک' },
    },
  },
  {
    root: 'منع',
    madiMeaning: 'بازداشت / منع کرد',
    mudariStem: 'بازدار / منع کن',
    passiveMadi: 'منع شد',
    passiveMudariStem: 'منع شو',
    nounMeaning: 'منع / جلوگیری',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      iftial: { madi: 'خودداری کرد / بازایستاد', mudari: 'خودداری کن', noun: 'امتناع' },
    },
  },
  {
    root: 'سمح',
    madiMeaning: 'اجازه داد / بخشید',
    mudariStem: 'اجازه ده',
    passiveMadi: 'اجازه داده شد',
    passiveMudariStem: 'اجازه داده شو',
    nounMeaning: 'گذشت / اجازه',
    mudariEyeVowel: 'a',
    mazidMeanings: {
      tafaaul: { madi: 'گذشت کرد / تسامح ورزید', mudari: 'گذشت کن', noun: 'تسامح' },
    },
  },
  {
    root: 'نسي',
    madiMeaning: 'فراموش کرد',
    mudariStem: 'فراموش کن',
    passiveMadi: 'فراموش شد',
    passiveMudariStem: 'فراموش شو',
    nounMeaning: 'فراموشی',
    weakType: 'ناقص یائی',
  },
  {
    root: 'قوي',
    madiMeaning: 'نیرومند شد',
    mudariStem: 'نیرومند شو',
    passiveMadi: 'تقویت شد',
    passiveMudariStem: 'قوی شو',
    nounMeaning: 'قدرت / نیرو',
    weakType: 'ناقص یائی',
  },
  {
    root: 'مشي',
    madiMeaning: 'راه رفت',
    mudariStem: 'راه رو',
    passiveMadi: 'راه رفته شد',
    passiveMudariStem: 'راه رفته شو',
    nounMeaning: 'راه رفتن',
    weakType: 'ناقص یائی',
  },
  {
    root: 'بقي',
    madiMeaning: 'باقی ماند',
    mudariStem: 'باقی بمان',
    passiveMadi: 'باقی گذاشته شد',
    passiveMudariStem: 'باقی گذاشته شو',
    nounMeaning: 'ماندن / بقا',
    weakType: 'ناقص یائی',
  },
  {
    root: 'وعد',
    madiMeaning: 'وعده داد',
    mudariStem: 'وعده ده',
    passiveMadi: 'وعده داده شد',
    passiveMudariStem: 'وعده داده شو',
    nounMeaning: 'وعده دادن',
    weakType: 'معتل مثال واوی',
  },
  {
    root: 'وهب',
    madiMeaning: 'بخشید',
    mudariStem: 'بخش',
    passiveMadi: 'بخشیده شد',
    passiveMudariStem: 'بخشیده شو',
    nounMeaning: 'بخشش / هبه',
    weakType: 'معتل مثال واوی',
  },
  {
    root: 'حمل',
    madiMeaning: 'حمل کرد / برداشت',
    mudariStem: 'حمل کن',
    passiveMadi: 'حمل شد',
    passiveMudariStem: 'حمل شو',
    nounMeaning: 'حمل کردن',
    mudariEyeVowel: 'i',
  },
  {
    root: 'وضع',
    madiMeaning: 'قرار داد / گذاشت',
    mudariStem: 'قرار ده',
    passiveMadi: 'نهاده شد',
    passiveMudariStem: 'نهاده شو',
    nounMeaning: 'گذاشتن / وضع',
    weakType: 'معتل مثال واوی',
  },
  {
    root: 'رضي',
    madiMeaning: 'خشنود شد',
    mudariStem: 'خشنود شو',
    passiveMadi: 'مورد خشنودی قرار گرفت',
    passiveMudariStem: 'خشنود شو',
    nounMeaning: 'خشنودی / رضا',
    weakType: 'ناقص یائی',
  },
  {
    root: 'هدي',
    madiMeaning: 'هدایت کرد / راهنمایی کرد',
    mudariStem: 'راهنمایی کن',
    passiveMadi: 'هدایت شد',
    passiveMudariStem: 'هدایت شو',
    nounMeaning: 'هدایت / راهنمایی',
    weakType: 'ناقص یائی',
  },
];

// Irregular / Hollow / Defective / Assimilated / Doubled special forms lookup
const SPECIAL_VERB_ENTRIES: SpecialVerbForm[] = [
  // كان / يكون / كن
  {
    madiFa: 'بود',
    mudariStemFa: 'باش',
    amrFa: 'باش',
    root: 'كون',
    weakType: 'فعل ناقصه / اجوف واوی',
    babId: 'mujarrad',
    exactForms: {
      كان: { tense: 'madi', sighahNo: 1 },
      كانا: { tense: 'madi', sighahNo: 2 },
      كانوا: { tense: 'madi', sighahNo: 3 },
      كانت: { tense: 'madi', sighahNo: 4 },
      كانتا: { tense: 'madi', sighahNo: 5 },
      كن: { tense: 'amr', sighahNo: 7, meaningOverride: 'باش (یا صیغه ۶ ماضی: بودند)' },
      كنت: { tense: 'madi', sighahNo: 7 },
      كنتما: { tense: 'madi', sighahNo: 8 },
      كنتم: { tense: 'madi', sighahNo: 9 },
      كنتن: { tense: 'madi', sighahNo: 12 },
      كنا: { tense: 'madi', sighahNo: 14 },
      يكون: { tense: 'mudari', sighahNo: 1 },
      يكونان: { tense: 'mudari', sighahNo: 2 },
      يكونون: { tense: 'mudari', sighahNo: 3 },
      يكونوا: { tense: 'mudari', sighahNo: 3 },
      تكون: { tense: 'mudari', sighahNo: 4 },
      تكونان: { tense: 'mudari', sighahNo: 5 },
      يكن: { tense: 'mudari', sighahNo: 6 },
      تكونون: { tense: 'mudari', sighahNo: 9 },
      تكونوا: { tense: 'mudari', sighahNo: 9 },
      تكونين: { tense: 'mudari', sighahNo: 10 },
      تكوني: { tense: 'mudari', sighahNo: 10 },
      اكون: { tense: 'mudari', sighahNo: 13 },
      نكون: { tense: 'mudari', sighahNo: 14 },
      كونا: { tense: 'amr', sighahNo: 8 },
      كونوا: { tense: 'amr', sighahNo: 9 },
      كوني: { tense: 'amr', sighahNo: 10 },
    },
  },
  // ليس
  {
    madiFa: 'نیست',
    mudariStemFa: 'نیست',
    amrFa: 'نیست',
    root: 'ليس',
    weakType: 'فعل جامد از افعال ناقصه (فقط ماضی دارد ولی معنای حال منفی می‌دهد)',
    babId: 'mujarrad',
    exactForms: {
      ليس: { tense: 'madi', sighahNo: 1, meaningOverride: 'نیست' },
      ليسا: { tense: 'madi', sighahNo: 2, meaningOverride: 'نیستند (آن دو)' },
      ليسوا: { tense: 'madi', sighahNo: 3, meaningOverride: 'نیستند' },
      ليست: { tense: 'madi', sighahNo: 4, meaningOverride: 'نیست (مؤنث)' },
      ليستا: { tense: 'madi', sighahNo: 5, meaningOverride: 'نیستند (آن دو زن)' },
      لست: { tense: 'madi', sighahNo: 7, meaningOverride: 'نیستی / نیستم' },
      لستم: { tense: 'madi', sighahNo: 9, meaningOverride: 'نیستید' },
      لستن: { tense: 'madi', sighahNo: 12, meaningOverride: 'نیستید (زنان)' },
      لسنا: { tense: 'madi', sighahNo: 14, meaningOverride: 'نیستیم' },
    },
  },
  // صار
  {
    madiFa: 'شد / گشت',
    mudariStemFa: 'شو',
    amrFa: 'شو',
    root: 'صير',
    weakType: 'فعل ناقصه / اجوف یائی',
    babId: 'mujarrad',
    exactForms: {
      صار: { tense: 'madi', sighahNo: 1 },
      صارت: { tense: 'madi', sighahNo: 4 },
      صاروا: { tense: 'madi', sighahNo: 3 },
      صرت: { tense: 'madi', sighahNo: 7 },
      صرنا: { tense: 'madi', sighahNo: 14 },
      يصير: { tense: 'mudari', sighahNo: 1 },
      تصير: { tense: 'mudari', sighahNo: 4 },
      يصيرون: { tense: 'mudari', sighahNo: 3 },
    },
  },
  // أصبح
  {
    madiFa: 'شد / بامداد کرد',
    mudariStemFa: 'شو',
    amrFa: 'شو',
    root: 'صبح',
    weakType: 'فعل ناقصه در باب إفعال',
    babId: 'ifal',
    exactForms: {
      اصبح: { tense: 'madi', sighahNo: 1 },
      اصبحت: { tense: 'madi', sighahNo: 4 },
      اصبحوا: { tense: 'madi', sighahNo: 3 },
      اصبحنا: { tense: 'madi', sighahNo: 14 },
      يصبح: { tense: 'mudari', sighahNo: 1 },
      تصبح: { tense: 'mudari', sighahNo: 4 },
      يصبحون: { tense: 'mudari', sighahNo: 3 },
      نصيح: { tense: 'mudari', sighahNo: 14 },
      نصبح: { tense: 'mudari', sighahNo: 14 },
    },
  },
  // قال / يقول / قل
  {
    madiFa: 'گفت',
    mudariStemFa: 'گو',
    amrFa: 'بگو',
    passiveMadiFa: 'گفته شد',
    root: 'قول',
    weakType: 'معتل اجوف واوی',
    babId: 'mujarrad',
    exactForms: {
      قال: { tense: 'madi', sighahNo: 1 },
      قالا: { tense: 'madi', sighahNo: 2 },
      قالوا: { tense: 'madi', sighahNo: 3 },
      قالت: { tense: 'madi', sighahNo: 4 },
      قالتا: { tense: 'madi', sighahNo: 5 },
      قلن: { tense: 'madi', sighahNo: 6 },
      قلت: { tense: 'madi', sighahNo: 7 },
      قلتما: { tense: 'madi', sighahNo: 8 },
      قلتم: { tense: 'madi', sighahNo: 9 },
      قلتن: { tense: 'madi', sighahNo: 12 },
      قلنا: { tense: 'madi', sighahNo: 14 },
      قيل: { tense: 'madi', sighahNo: 1, voice: 'passive' },
      يقول: { tense: 'mudari', sighahNo: 1 },
      يقولان: { tense: 'mudari', sighahNo: 2 },
      يقولون: { tense: 'mudari', sighahNo: 3 },
      تقول: { tense: 'mudari', sighahNo: 4 },
      يقلن: { tense: 'mudari', sighahNo: 6 },
      تقولون: { tense: 'mudari', sighahNo: 9 },
      تقولين: { tense: 'mudari', sighahNo: 10 },
      اقول: { tense: 'mudari', sighahNo: 13 },
      نقول: { tense: 'mudari', sighahNo: 14 },
      يقل: { tense: 'mudari', sighahNo: 1 },
      تقل: { tense: 'mudari', sighahNo: 7 },
      قل: { tense: 'amr', sighahNo: 7 },
      قولا: { tense: 'amr', sighahNo: 8 },
      قولوا: { tense: 'amr', sighahNo: 9 },
      قولي: { tense: 'amr', sighahNo: 10 },
    },
  },
  // باع / يبيع / بع
  {
    madiFa: 'فروخت',
    mudariStemFa: 'فروش',
    amrFa: 'بفروش',
    passiveMadiFa: 'فروخته شد',
    root: 'بيع',
    weakType: 'معتل اجوف یائی',
    babId: 'mujarrad',
    exactForms: {
      باع: { tense: 'madi', sighahNo: 1 },
      باعوا: { tense: 'madi', sighahNo: 3 },
      باعت: { tense: 'madi', sighahNo: 4 },
      بعت: { tense: 'madi', sighahNo: 7 },
      بعنا: { tense: 'madi', sighahNo: 14 },
      يبيع: { tense: 'mudari', sighahNo: 1 },
      تبيع: { tense: 'mudari', sighahNo: 4 },
      يبيعون: { tense: 'mudari', sighahNo: 3 },
      ابيع: { tense: 'mudari', sighahNo: 13 },
      نبيع: { tense: 'mudari', sighahNo: 14 },
      بع: { tense: 'amr', sighahNo: 7 },
      بيعوا: { tense: 'amr', sighahNo: 9 },
    },
  },
  // عاد / يعود
  {
    madiFa: 'بازگشت',
    mudariStemFa: 'بازگرد',
    amrFa: 'بازگرد',
    root: 'عود',
    weakType: 'معتل اجوف واوی',
    babId: 'mujarrad',
    exactForms: {
      عاد: { tense: 'madi', sighahNo: 1 },
      عادوا: { tense: 'madi', sighahNo: 3 },
      عادت: { tense: 'madi', sighahNo: 4 },
      عدت: { tense: 'madi', sighahNo: 7 },
      عدنا: { tense: 'madi', sighahNo: 14 },
      يعود: { tense: 'mudari', sighahNo: 1 },
      يعودون: { tense: 'mudari', sighahNo: 3 },
      تعود: { tense: 'mudari', sighahNo: 4 },
      اعود: { tense: 'mudari', sighahNo: 13 },
      نعود: { tense: 'mudari', sighahNo: 14 },
      عد: { tense: 'amr', sighahNo: 7 },
    },
  },
  // زاد / يزيد
  {
    madiFa: 'افزود / زیاد شد',
    mudariStemFa: 'افزای',
    amrFa: 'بیافزا',
    root: 'زيد',
    weakType: 'معتل اجوف یائی',
    babId: 'mujarrad',
    exactForms: {
      زاد: { tense: 'madi', sighahNo: 1 },
      زادت: { tense: 'madi', sighahNo: 4 },
      زادوا: { tense: 'madi', sighahNo: 3 },
      يزيد: { tense: 'mudari', sighahNo: 1 },
      تزيد: { tense: 'mudari', sighahNo: 4 },
      يزيدون: { tense: 'mudari', sighahNo: 3 },
      زد: { tense: 'amr', sighahNo: 7 },
    },
  },
  // خاف / يخاف
  {
    madiFa: 'ترسید',
    mudariStemFa: 'ترس',
    amrFa: 'بترس',
    root: 'خوف',
    weakType: 'معتل اجوف واوی',
    babId: 'mujarrad',
    exactForms: {
      خاف: { tense: 'madi', sighahNo: 1 },
      خافت: { tense: 'madi', sighahNo: 4 },
      خافوا: { tense: 'madi', sighahNo: 3 },
      خفت: { tense: 'madi', sighahNo: 7 },
      خفنا: { tense: 'madi', sighahNo: 14 },
      يخاف: { tense: 'mudari', sighahNo: 1 },
      تخاف: { tense: 'mudari', sighahNo: 4 },
      يخافون: { tense: 'mudari', sighahNo: 3 },
      اخاف: { tense: 'mudari', sighahNo: 13 },
      نخاف: { tense: 'mudari', sighahNo: 14 },
      خف: { tense: 'amr', sighahNo: 7 },
    },
  },
  // نام / ينام
  {
    madiFa: 'خوابید',
    mudariStemFa: 'خواب',
    amrFa: 'بخواب',
    root: 'نوم',
    weakType: 'معتل اجوف واوی',
    babId: 'mujarrad',
    exactForms: {
      نام: { tense: 'madi', sighahNo: 1 },
      نامت: { tense: 'madi', sighahNo: 4 },
      ناموا: { tense: 'madi', sighahNo: 3 },
      نمت: { tense: 'madi', sighahNo: 7 },
      نمنا: { tense: 'madi', sighahNo: 14 },
      ينام: { tense: 'mudari', sighahNo: 1 },
      تنام: { tense: 'mudari', sighahNo: 4 },
      ينامون: { tense: 'mudari', sighahNo: 3 },
      انام: { tense: 'mudari', sighahNo: 13 },
      ننام: { tense: 'mudari', sighahNo: 14 },
      نم: { tense: 'amr', sighahNo: 7 },
    },
  },
  // أراد / يريد
  {
    madiFa: 'خواست',
    mudariStemFa: 'خواه',
    amrFa: 'بخواه',
    root: 'رود',
    weakType: 'معتل اجوف در باب إفعال',
    babId: 'ifal',
    exactForms: {
      اراد: { tense: 'madi', sighahNo: 1 },
      ارادت: { tense: 'madi', sighahNo: 4 },
      ارادوا: { tense: 'madi', sighahNo: 3 },
      اردت: { tense: 'madi', sighahNo: 7 },
      اردنا: { tense: 'madi', sighahNo: 14 },
      يريد: { tense: 'mudari', sighahNo: 1 },
      تريد: { tense: 'mudari', sighahNo: 4 },
      يريدون: { tense: 'mudari', sighahNo: 3 },
      تريدون: { tense: 'mudari', sighahNo: 9 },
      اريد: { tense: 'mudari', sighahNo: 13 },
      نريد: { tense: 'mudari', sighahNo: 14 },
    },
  },
  // استطاع / يستطيع
  {
    madiFa: 'توانست',
    mudariStemFa: 'توان',
    amrFa: 'بتوان',
    root: 'طوع',
    weakType: 'معتل اجوف در باب استفعال',
    babId: 'istifal',
    exactForms: {
      استطاع: { tense: 'madi', sighahNo: 1 },
      استطاعت: { tense: 'madi', sighahNo: 4 },
      استطاعوا: { tense: 'madi', sighahNo: 3 },
      استطعت: { tense: 'madi', sighahNo: 7 },
      استطعنا: { tense: 'madi', sighahNo: 14 },
      يستطيع: { tense: 'mudari', sighahNo: 1 },
      تستطيع: { tense: 'mudari', sighahNo: 4 },
      يستطيعون: { tense: 'mudari', sighahNo: 3 },
      تستطيعون: { tense: 'mudari', sighahNo: 9 },
      استطيع: { tense: 'mudari', sighahNo: 13 },
      نستطيع: { tense: 'mudari', sighahNo: 14 },
    },
  },
  // رأى / يرى
  {
    madiFa: 'دید',
    mudariStemFa: 'بین',
    amrFa: 'ببین',
    passiveMadiFa: 'دیده شد',
    root: 'راي',
    weakType: 'مهموز العین و ناقص یائی',
    babId: 'mujarrad',
    exactForms: {
      راي: { tense: 'madi', sighahNo: 1 },
      رات: { tense: 'madi', sighahNo: 4 },
      راوا: { tense: 'madi', sighahNo: 3 },
      رايت: { tense: 'madi', sighahNo: 7 },
      رايتم: { tense: 'madi', sighahNo: 9 },
      راينا: { tense: 'madi', sighahNo: 14 },
      يري: { tense: 'mudari', sighahNo: 1 },
      تري: { tense: 'mudari', sighahNo: 4 },
      يرون: { tense: 'mudari', sighahNo: 3 },
      ترون: { tense: 'mudari', sighahNo: 9 },
      اري: { tense: 'mudari', sighahNo: 13 },
      نري: { tense: 'mudari', sighahNo: 14 },
      ير: { tense: 'mudari', sighahNo: 1 },
    },
  },
  // جاء / يجيء
  {
    madiFa: 'آمد',
    mudariStemFa: 'آی',
    amrFa: 'بیا',
    root: 'جيء',
    weakType: 'معتل اجوف و مهموز اللام',
    babId: 'mujarrad',
    exactForms: {
      جاء: { tense: 'madi', sighahNo: 1 },
      جاءت: { tense: 'madi', sighahNo: 4 },
      جاؤوا: { tense: 'madi', sighahNo: 3 },
      جاءوا: { tense: 'madi', sighahNo: 3 },
      جئت: { tense: 'madi', sighahNo: 7 },
      جئنا: { tense: 'madi', sighahNo: 14 },
      يجيء: { tense: 'mudari', sighahNo: 1 },
      تجيء: { tense: 'mudari', sighahNo: 4 },
    },
  },
  // أتى / يأتي
  {
    madiFa: 'آمد / آورد',
    mudariStemFa: 'آی',
    amrFa: 'بیا',
    root: 'اتي',
    weakType: 'مهموز الفاء و ناقص یائی',
    babId: 'mujarrad',
    exactForms: {
      اتي: { tense: 'madi', sighahNo: 1 },
      اتت: { tense: 'madi', sighahNo: 4 },
      اتوا: { tense: 'madi', sighahNo: 3 },
      اتيت: { tense: 'madi', sighahNo: 7 },
      اتينا: { tense: 'madi', sighahNo: 14 },
      ياتي: { tense: 'mudari', sighahNo: 1 },
      تاتي: { tense: 'mudari', sighahNo: 4 },
      ياتون: { tense: 'mudari', sighahNo: 3 },
      ناتي: { tense: 'mudari', sighahNo: 14 },
    },
  },
  // دعا / يدعو / ادع
  {
    madiFa: 'خواند / دعا کرد / دعوت کرد',
    mudariStemFa: 'خوان',
    amrFa: 'بخوان / دعا کن',
    passiveMadiFa: 'دعوت شد',
    root: 'دعو',
    weakType: 'معتل ناقص واوی',
    babId: 'mujarrad',
    exactForms: {
      دعا: { tense: 'madi', sighahNo: 1 },
      دعت: { tense: 'madi', sighahNo: 4 },
      دعوا: { tense: 'madi', sighahNo: 3 },
      دعوت: { tense: 'madi', sighahNo: 7 },
      دعونا: { tense: 'madi', sighahNo: 14 },
      يدعو: { tense: 'mudari', sighahNo: 1 },
      تدعو: { tense: 'mudari', sighahNo: 4 },
      يدعون: { tense: 'mudari', sighahNo: 3 },
      ادعو: { tense: 'mudari', sighahNo: 13 },
      ندعو: { tense: 'mudari', sighahNo: 14 },
      ادع: { tense: 'amr', sighahNo: 7 },
    },
  },
  // أعطى / يعطي / أعط
  {
    madiFa: 'داد / عطا کرد',
    mudariStemFa: 'ده',
    amrFa: 'بده',
    passiveMadiFa: 'داده شد',
    root: 'عطو',
    weakType: 'معتل ناقص در باب إفعال',
    babId: 'ifal',
    exactForms: {
      اعطي: { tense: 'madi', sighahNo: 1 },
      اعطت: { tense: 'madi', sighahNo: 4 },
      اعطوا: { tense: 'madi', sighahNo: 3 },
      اعطيت: { tense: 'madi', sighahNo: 7 },
      اعطينا: { tense: 'madi', sighahNo: 14 },
      يعطي: { tense: 'mudari', sighahNo: 1 },
      تعطي: { tense: 'mudari', sighahNo: 4 },
      يعطون: { tense: 'mudari', sighahNo: 3 },
      نعطي: { tense: 'mudari', sighahNo: 14 },
      اعط: { tense: 'amr', sighahNo: 7 },
    },
  },
  // اشترى / يشتري
  {
    madiFa: 'خرید',
    mudariStemFa: 'خر',
    amrFa: 'بخر',
    passiveMadiFa: 'خریده شد',
    root: 'شري',
    weakType: 'معتل ناقص در باب افتعال',
    babId: 'iftial',
    exactForms: {
      اشتري: { tense: 'madi', sighahNo: 1 },
      اشترت: { tense: 'madi', sighahNo: 4 },
      اشتروا: { tense: 'madi', sighahNo: 3 },
      اشتريت: { tense: 'madi', sighahNo: 7 },
      اشترينا: { tense: 'madi', sighahNo: 14 },
      يشتري: { tense: 'mudari', sighahNo: 1 },
      تشتري: { tense: 'mudari', sighahNo: 4 },
      يشترون: { tense: 'mudari', sighahNo: 3 },
      نشتري: { tense: 'mudari', sighahNo: 14 },
      اشتر: { tense: 'amr', sighahNo: 7 },
    },
  },
  // وجد / يجد / جد
  {
    madiFa: 'یافت / پیدا کرد',
    mudariStemFa: 'یاب',
    amrFa: 'بیاب',
    passiveMadiFa: 'یافته شد',
    root: 'وجد',
    weakType: 'معتل مثال واوی (فاءالفعل واو در مضارع و امر حذف شده)',
    babId: 'mujarrad',
    exactForms: {
      وجد: { tense: 'madi', sighahNo: 1 },
      وجدت: { tense: 'madi', sighahNo: 4 },
      وجدوا: { tense: 'madi', sighahNo: 3 },
      وجدنا: { tense: 'madi', sighahNo: 14 },
      يجد: { tense: 'mudari', sighahNo: 1 },
      تجد: { tense: 'mudari', sighahNo: 4 },
      يجدون: { tense: 'mudari', sighahNo: 3 },
      اجد: { tense: 'mudari', sighahNo: 13 },
      نجد: { tense: 'mudari', sighahNo: 14 },
      جد: { tense: 'amr', sighahNo: 7 },
    },
  },
  // وصل / يصل / صل
  {
    madiFa: 'رسید',
    mudariStemFa: 'رس',
    amrFa: 'برس',
    root: 'وصل',
    weakType: 'معتل مثال واوی',
    babId: 'mujarrad',
    exactForms: {
      وصل: { tense: 'madi', sighahNo: 1 },
      وصلت: { tense: 'madi', sighahNo: 4 },
      وصلوا: { tense: 'madi', sighahNo: 3 },
      وصلنا: { tense: 'madi', sighahNo: 14 },
      يصل: { tense: 'mudari', sighahNo: 1 },
      تصل: { tense: 'mudari', sighahNo: 4 },
      يصلون: { tense: 'mudari', sighahNo: 3 },
      اصل: { tense: 'mudari', sighahNo: 13 },
      نصل: { tense: 'mudari', sighahNo: 14 },
      صل: { tense: 'amr', sighahNo: 7 },
    },
  },
  // أحب / يحب
  {
    madiFa: 'دوست داشت',
    mudariStemFa: 'دوست دار',
    amrFa: 'دوست بدار',
    root: 'حبب',
    weakType: 'فعل مضاعف در باب إفعال',
    babId: 'ifal',
    exactForms: {
      احب: { tense: 'madi', sighahNo: 1 },
      احبت: { tense: 'madi', sighahNo: 4 },
      احبوا: { tense: 'madi', sighahNo: 3 },
      احببت: { tense: 'madi', sighahNo: 7 },
      احببنا: { tense: 'madi', sighahNo: 14 },
      يحب: { tense: 'mudari', sighahNo: 1 },
      تحب: { tense: 'mudari', sighahNo: 4 },
      يحبون: { tense: 'mudari', sighahNo: 3 },
      تحبون: { tense: 'mudari', sighahNo: 9 },
      تحبين: { tense: 'mudari', sighahNo: 10 },
      نحب: { tense: 'mudari', sighahNo: 14 },
    },
  },
  // خذ / كل / مر (مهموز الفاء امر)
  {
    madiFa: 'گرفت',
    mudariStemFa: 'گیر',
    amrFa: 'بگیر',
    root: 'اخذ',
    weakType: 'مهموز الفاء (در امر همزه حذف می‌شود)',
    babId: 'mujarrad',
    exactForms: {
      خذ: { tense: 'amr', sighahNo: 7 },
      خذا: { tense: 'amr', sighahNo: 8 },
      خذوا: { tense: 'amr', sighahNo: 9 },
      خذي: { tense: 'amr', sighahNo: 10 },
    },
  },
  {
    madiFa: 'خورد',
    mudariStemFa: 'خور',
    amrFa: 'بخور',
    root: 'اكل',
    weakType: 'مهموز الفاء (در امر همزه حذف می‌شود)',
    babId: 'mujarrad',
    exactForms: {
      كل: { tense: 'amr', sighahNo: 7 },
      كلا: { tense: 'amr', sighahNo: 8 },
      كلوا: { tense: 'amr', sighahNo: 9 },
      كلي: { tense: 'amr', sighahNo: 10 },
    },
  },
  // قام / يقوم / قم
  {
    madiFa: 'برخاست / ایستاد',
    mudariStemFa: 'برخیز',
    amrFa: 'برخیز',
    root: 'قوم',
    weakType: 'معتل اجوف واوی',
    babId: 'mujarrad',
    exactForms: {
      قام: { tense: 'madi', sighahNo: 1 },
      قامت: { tense: 'madi', sighahNo: 4 },
      قاموا: { tense: 'madi', sighahNo: 3 },
      قمت: { tense: 'madi', sighahNo: 7 },
      قمنا: { tense: 'madi', sighahNo: 14 },
      يقوم: { tense: 'mudari', sighahNo: 1 },
      تقوم: { tense: 'mudari', sighahNo: 4 },
      يقومون: { tense: 'mudari', sighahNo: 3 },
      تقومون: { tense: 'mudari', sighahNo: 9 },
      اقوم: { tense: 'mudari', sighahNo: 13 },
      نقوم: { tense: 'mudari', sighahNo: 14 },
      قم: { tense: 'amr', sighahNo: 7 },
      قوموا: { tense: 'amr', sighahNo: 9 },
    },
  },
  // نسي / ينسى / انس
  {
    madiFa: 'فراموش کرد',
    mudariStemFa: 'فراموش کن',
    amrFa: 'فراموش کن',
    root: 'نسي',
    weakType: 'معتل ناقص یائی',
    babId: 'mujarrad',
    exactForms: {
      نسي: { tense: 'madi', sighahNo: 1 },
      نسيت: { tense: 'madi', sighahNo: 4 },
      نسوا: { tense: 'madi', sighahNo: 3 },
      نسينا: { tense: 'madi', sighahNo: 14 },
      ينسي: { tense: 'mudari', sighahNo: 1 },
      تنسي: { tense: 'mudari', sighahNo: 4 },
      ينسون: { tense: 'mudari', sighahNo: 3 },
      انسي: { tense: 'mudari', sighahNo: 13 },
      ننسي: { tense: 'mudari', sighahNo: 14 },
      ننس: { tense: 'mudari', sighahNo: 14 },
      انس: { tense: 'amr', sighahNo: 7 },
    },
  },
  // وعد / يعد / عد
  {
    madiFa: 'وعده داد',
    mudariStemFa: 'وعده ده',
    amrFa: 'وعده بده',
    root: 'وعد',
    weakType: 'معتل مثال واوی (واو در مضارع و امر حذف می‌شود)',
    babId: 'mujarrad',
    exactForms: {
      وعد: { tense: 'madi', sighahNo: 1 },
      وعدت: { tense: 'madi', sighahNo: 4 },
      وعدوا: { tense: 'madi', sighahNo: 3 },
      يعد: { tense: 'mudari', sighahNo: 1 },
      تعد: { tense: 'mudari', sighahNo: 4 },
      يعدون: { tense: 'mudari', sighahNo: 3 },
      اعد: { tense: 'mudari', sighahNo: 13 },
      نعد: { tense: 'mudari', sighahNo: 14 },
    },
  },
  // سعى / يسعى
  {
    madiFa: 'کوشش کرد / سعی کرد',
    mudariStemFa: 'کوشش کن',
    amrFa: 'کوشش کن',
    root: 'سعي',
    weakType: 'معتل ناقص یائی',
    babId: 'mujarrad',
    exactForms: {
      سعي: { tense: 'madi', sighahNo: 1 },
      سعت: { tense: 'madi', sighahNo: 4 },
      سعوا: { tense: 'madi', sighahNo: 3 },
      سعيت: { tense: 'madi', sighahNo: 7 },
      سعينا: { tense: 'madi', sighahNo: 14 },
      يسعي: { tense: 'mudari', sighahNo: 1 },
      تسعي: { tense: 'mudari', sighahNo: 4 },
      يسعون: { tense: 'mudari', sighahNo: 3 },
      نسعي: { tense: 'mudari', sighahNo: 14 },
    },
  },
];

// Standalone Pronouns, Particles, Question Words, Numbers & Frequent Exam Nouns
interface LexiconWordMeta {
  category: ArabicWordCategory;
  translationFa: string;
  subtype: string;
  gender?: 'مذکر' | 'مؤنث';
  numberLabel?: 'مفرد' | 'مثنی' | 'جمع مذکر سالم' | 'جمع مؤنث سالم' | 'جمع مکسر';
  examTip?: string;
}

const FIXED_LEXICON: Record<string, LexiconWordMeta> = {
  // ضمایر منفصل مرفوعی
  هو: { category: 'pronoun', translationFa: 'او (مذکر)', subtype: 'ضمیر منفصل مرفوعی (مفرد مذکر غایب)', gender: 'مذکر', numberLabel: 'مفرد' },
  هي: { category: 'pronoun', translationFa: 'او (مؤنث)', subtype: 'ضمیر منفصل مرفوعی (مفرد مؤنث غایب)', gender: 'مؤنث', numberLabel: 'مفرد' },
  هما: { category: 'pronoun', translationFa: 'آن دو نفر', subtype: 'ضمیر منفصل مرفوعی (مثنی غایب)', gender: 'مذکر', numberLabel: 'مثنی' },
  هم: { category: 'pronoun', translationFa: 'آن‌ها / ایشان (مذکر)', subtype: 'ضمیر منفصل مرفوعی (جمع مذکر غایب)', gender: 'مذکر', numberLabel: 'جمع مذکر سالم' },
  هن: { category: 'pronoun', translationFa: 'آن زنان', subtype: 'ضمیر منفصل مرفوعی (جمع مؤنث غایب)', gender: 'مؤنث', numberLabel: 'جمع مؤنث سالم' },
  انت: { category: 'pronoun', translationFa: 'تو', subtype: 'ضمیر منفصل مرفوعی (مخاطب مفرد)', gender: 'مذکر', numberLabel: 'مفرد', examTip: 'با فتحه تاء (أَنتَ) مذکر و با کسره تاء (أَنتِ) مؤنث است.' },
  انتما: { category: 'pronoun', translationFa: 'شما دو نفر', subtype: 'ضمیر منفصل مرفوعی (مثنی مخاطب)', gender: 'مذکر', numberLabel: 'مثنی' },
  انتم: { category: 'pronoun', translationFa: 'شما (مردان / جمع)', subtype: 'ضمیر منفصل مرفوعی (جمع مذکر مخاطب)', gender: 'مذکر', numberLabel: 'جمع مذکر سالم' },
  انتن: { category: 'pronoun', translationFa: 'شما زنان', subtype: 'ضمیر منفصل مرفوعی (جمع مؤنث مخاطب)', gender: 'مؤنث', numberLabel: 'جمع مؤنث سالم' },
  انا: { category: 'pronoun', translationFa: 'من', subtype: 'ضمیر منفصل مرفوعی (متکلم وحده)', gender: 'مذکر', numberLabel: 'مفرد' },
  نحن: { category: 'pronoun', translationFa: 'ما', subtype: 'ضمیر منفصل مرفوعی (متکلم مع الغیر)', gender: 'مذکر', numberLabel: 'جمع مکسر' },

  // اسماء اشاره
  هذا: { category: 'pronoun', translationFa: 'این (مذکر)', subtype: 'اسم اشاره به نزدیک (مفرد مذکر)', examTip: 'اگر بعد از اسم اشاره، اسم «ال‌دار» بیاید، معمولاً «مشارٌالیه» و معادل «این ...» مفرد ترجمه می‌شود (مثلاً هذا الکتابُ = این کتاب).' },
  هذه: { category: 'pronoun', translationFa: 'این (مؤنث / جمع غیرعاقل)', subtype: 'اسم اشاره به نزدیک (مفرد مؤنث / جمع بی‌جان)', examTip: 'نکته طلایی امتحان: برای جمع‌های بی‌جان (جمع مکسر اشیاء) از «هذه / تلک» به عنوان مفرد مؤنث استفاده می‌شود!' },
  هذان: { category: 'pronoun', translationFa: 'این دو (مذکر)', subtype: 'اسم اشاره مثنی مذکر (در حالت رفع)' },
  هذين: { category: 'pronoun', translationFa: 'این دو (مذکر)', subtype: 'اسم اشاره مثنی مذکر (در حالت نصب و جر)' },
  هاتان: { category: 'pronoun', translationFa: 'این دو (مؤنث)', subtype: 'اسم اشاره مثنی مؤنث (رفع)' },
  هاتين: { category: 'pronoun', translationFa: 'این دو (مؤنث)', subtype: 'اسم اشاره مثنی مؤنث (نصب/جر)' },
  هؤلاء: { category: 'pronoun', translationFa: 'اینان / این‌ها (انسان‌ها)', subtype: 'اسم اشاره جمع نزدیک (عاقل)' },
  ذلك: { category: 'pronoun', translationFa: 'آن (مذکر)', subtype: 'اسم اشاره به دور (مفرد مذکر)' },
  تلك: { category: 'pronoun', translationFa: 'آن (مؤنث / جمع غیرعاقل)', subtype: 'اسم اشاره به دور (مفرد مؤنث)' },
  اولئك: { category: 'pronoun', translationFa: 'آنان / آن اشخاص', subtype: 'اسم اشاره جمع دور (عاقل)' },
  هنا: { category: 'pronoun', translationFa: 'اینجا', subtype: 'اسم اشاره مکانی (ظرف مکان)' },
  هناك: { category: 'pronoun', translationFa: 'آنجا / وجود دارد', subtype: 'اسم اشاره مکانی (در ابتدای جمله اغلب «وجود دارد» ترجمه می‌شود)' },

  // اسماء موصول
  الذي: { category: 'pronoun', translationFa: 'کسی که / آنچه که', subtype: 'اسم موصول خاص (مفرد مذکر)', examTip: 'اگر اسم موصول پس از اسم معرفه بیاید، صفت است و «که» ترجمه می‌شود (الطّالِبُ الّذی = دانش‌آموزی که).' },
  التي: { category: 'pronoun', translationFa: 'کسی که / چیزی که (مؤنث)', subtype: 'اسم موصول خاص (مفرد مؤنث و جمع مکسر بی‌جان)' },
  اللذان: { category: 'pronoun', translationFa: 'دو نفری که (مذکر)', subtype: 'اسم موصول مثنی مذکر' },
  اللتان: { category: 'pronoun', translationFa: 'دو نفری که (مؤنث)', subtype: 'اسم موصول مثنی مؤنث' },
  الذين: { category: 'pronoun', translationFa: 'کسانی که', subtype: 'اسم موصول جمع مذکر' },
  اللاتي: { category: 'pronoun', translationFa: 'زنانی که', subtype: 'اسم موصول جمع مؤنث' },
  اللواتي: { category: 'pronoun', translationFa: 'زنانی که', subtype: 'اسم موصول جمع مؤنث' },

  // حروف جر، جزم، نصب، عطف، مشبهه و ادوات پرسش
  في: { category: 'particle', translationFa: 'در', subtype: 'حرف جر (اسم پس از آن مجرور به کسره/یاء می‌شود)' },
  من: { category: 'particle', translationFa: 'از / چه کسی / کسی که', subtype: 'حرف جر (مِنْ = از) یا اسم استفهام/موصول (مَنْ = چه کسی / هرکس)', examTip: 'مِنْ (با کسره میم) = حرف جر «از» | مَنْ (با فتحه میم) = «چه کسی؟ / هرکس که».' },
  الي: { category: 'particle', translationFa: 'به / به سوی / تا', subtype: 'حرف جر' },
  علي: { category: 'particle', translationFa: 'بر / روی / بر عهده', subtype: 'حرف جر (اسم بعد از آن مجرور است؛ عَلَی + ضمیر = عَلَیهِ، عَلَیکَ)' },
  عن: { category: 'particle', translationFa: 'از / درباره', subtype: 'حرف جر' },
  حتي: { category: 'particle', translationFa: 'تا / تا اینکه / حتی', subtype: 'حرف جر یا حرف ناصبه مضارع', examTip: '«حتی» بر سر اسم = حرف جر «تا» | بر سر مضارع = ناصبه (مضارع التزامی: تا اینکه ...).' },
  مع: { category: 'particle', translationFa: 'با / همراه با', subtype: 'ظرف و مضاف (اسم بعد از آن مضاف‌الیه و مجرور است!)' },
  عند: { category: 'particle', translationFa: 'نزد / هنگامِ / دارد', subtype: 'ظرف مکان/زمان (عندی = دارم، عندَما = هنگامی که)' },
  بين: { category: 'particle', translationFa: 'میانِ / بینِ', subtype: 'ظرف مکان (مضاف)' },
  امام: { category: 'particle', translationFa: 'روبه روی / جلوی', subtype: 'ظرف مکان (أمامَ)' },
  خلف: { category: 'particle', translationFa: 'پشتِ / پشت سر', subtype: 'ظرف مکان' },
  وراء: { category: 'particle', translationFa: 'پشتِ', subtype: 'ظرف مکان' },
  فوق: { category: 'particle', translationFa: 'بالای', subtype: 'ظرف مکان' },
  تحت: { category: 'particle', translationFa: 'زیرِ', subtype: 'ظرف مکان' },
  قبل: { category: 'particle', translationFa: 'پیش از / قبل از', subtype: 'ظرف زمان' },
  بعد: { category: 'particle', translationFa: 'پس از / بعد از', subtype: 'ظرف زمان' },
  منذ: { category: 'particle', translationFa: 'از هنگامِ / از (زمانی)', subtype: 'حرف جر زمانی' },
  ان: { category: 'particle', translationFa: 'همانا / که / اگر', subtype: 'إِنَّ (مشبهة بالفعل: همانا) / أَنْ (ناصبه: که) / إِنْ (شرطیه: اگر)', examTip: 'تفاوت در امتحان: إِنَّ با اسم = «همانا» | أَنْ با مضارع = مضارع التزامی | إِنْ با دو فعل = «اگر»!' },
  انما: { category: 'particle', translationFa: 'جز این نیست که / فقط', subtype: 'ادات حصر' },
  كان: { category: 'particle', translationFa: 'بود / گویا', subtype: 'کانَ (فعل ناقصه: بود) یا کَأَنَّ (حرف مشبهه: گویا، مانند)' },
  لكن: { category: 'particle', translationFa: 'ولی / اما', subtype: 'لکِنَّ (مشبهة بالفعل) یا لکِنْ (حرف عطف)' },
  ليت: { category: 'particle', translationFa: 'ای کاش', subtype: 'از حروف مشبهة بالفعل (تمنا)' },
  لعل: { category: 'particle', translationFa: 'شاید / امید است', subtype: 'از حروف مشبهة بالفعل (امیدواری)' },
  قد: { category: 'particle', translationFa: 'قطعاً / به راستی / گاهی', subtype: 'حرف تحقیق یا تقلیل', examTip: 'قَدْ + فعل ماضی = «ماضی نقلی» (کرده است / قطعاً انجام داد) | قَدْ + مضارع = «گاهی / شاید».' },
  لقد: { category: 'particle', translationFa: 'به راستی / قطعاً', subtype: 'حرف تحقیق (معمولاً بر سر ماضی می‌آید و ماضی نقلی یا مؤکد می‌سازد)' },
  لم: { category: 'particle', translationFa: 'نـ ... (منفی‌ساز ماضی)', subtype: 'حرف جزم مضارع', examTip: 'نکته بسیار مهم امتحان: «لَمْ + فعل مضارع» به صورت «ماضی منفی» (نکرد / نرفت) ترجمه می‌شود!' },
  لما: { category: 'particle', translationFa: 'هنوز نـ ... / هنگامی که', subtype: 'لَمّا + مضارع = هنوز نکرده است | لَمّا + ماضی = هنگامی که' },
  لن: { category: 'particle', translationFa: 'هرگز نخواهد ...', subtype: 'حرف ناصبه مضارع', examTip: 'نکته بسیار مهم امتحان: «لَنْ + فعل مضارع» معادل آینده منفی مؤکد (هرگز نخواهد ...) ترجمه می‌شود!' },
  لا: { category: 'particle', translationFa: 'نه / نمی‌... / نکن', subtype: 'حرف نفی یا نهی یا نفی جنس', examTip: 'اگر آخر فعل مضارع مخاطب مجزوم شده (لا تَذهَبْ، لا تَکتُبوا) یعنی «نهی» (نرو / ننویسید)؛ اگر مرفوع ماند (لا یَکتُبُ، لا تَذهَبونَ) یعنی «نفی» (نمی‌نویسد، نمی‌روید)؛ با اسم منصوب بدون ال و تنوین (لا رَیبَ، لا إلهَ) = «لا نفی جنس» (هیچ ... نیست).' },
  ما: { category: 'particle', translationFa: 'نـ... / چه چیز / آنچه', subtype: 'ما نافیه / ما استفهامیه / ما موصوله', examTip: 'قبل از ماضی: ما کَتَبَ = ننوشت | در سؤال: ما هذا = این چیست؟ | وسط جمله: آنچه.' },
  هل: { category: 'particle', translationFa: 'آیا', subtype: 'حرف استفهام' },
  كيف: { category: 'particle', translationFa: 'چگونه / چطور', subtype: 'اسم استفهام' },
  اين: { category: 'particle', translationFa: 'کجا', subtype: 'اسم استفهام مکانی' },
  متي: { category: 'particle', translationFa: 'کی / چه زمانی', subtype: 'اسم استفهام زمانی' },
  ماذا: { category: 'particle', translationFa: 'چه چیزی', subtype: 'اسم استفهام' },
  لماذا: { category: 'particle', translationFa: 'چرا / برای چه', subtype: 'اسم استفهام' },
  كم: { category: 'particle', translationFa: 'چند / چقدر', subtype: 'اسم استفهام یا خبریه (بعد از کَمْ استفهامیه، اسم مفرد و منصوب = تمییز است!)' },
  اي: { category: 'particle', translationFa: 'کدام / هر', subtype: 'أَيّ (اسم استفهام/شرط) یا أَيْ (یعنی)' },
  نعم: { category: 'particle', translationFa: 'بله / چه نیکوست', subtype: 'حرف جواب (نَعَمْ = بله) یا فعل مدح (نِعْمَ = چه خوب است)' },
  بلي: { category: 'particle', translationFa: 'چرا / آری', subtype: 'حرف جواب برای پرسش منفی' },
  كلا: { category: 'particle', translationFa: 'هرگز / نه چنین است', subtype: 'حرف ردع و انکار' },
  كل: { category: 'noun', translationFa: 'همه / هر', subtype: 'اسم (مضاف) — کلّ + نکره = «هر ...» | کلّ + معرفه = «همه ...»' },
  بعض: { category: 'noun', translationFa: 'برخی / بعضی', subtype: 'اسم (مضاف)' },
  غير: { category: 'noun', translationFa: 'غیر از / جز / نا...', subtype: 'اسم (مضاف) — غَیر + صفت = نا... (مثلاً غیرُ مُفیدٍ = غیرمفید)' },
  سوي: { category: 'noun', translationFa: 'جز / غیر از', subtype: 'ادات استثناء / اسم' },
  الا: { category: 'particle', translationFa: 'مگر / جز / آیا نه', subtype: 'إِلّا (ادات استثنا: مگر) / أَلا (حرف تنبیه: آگاه باشید)' },
  سوف: { category: 'particle', translationFa: 'خواهد ... (آینده)', subtype: 'حرف استقبال — سَوفَ + مضارع = آینده (خواهد کرد)' },
  كي: { category: 'particle', translationFa: 'تا اینکه / برای اینکه', subtype: 'حرف ناصبه مضارع (مضارع التزامی می‌سازد)' },
  لكي: { category: 'particle', translationFa: 'تا اینکه / برای اینکه', subtype: 'حرف ناصبه مضارع' },
  ثم: { category: 'particle', translationFa: 'سپس / آنگاه', subtype: 'حرف عطف (ترتیب با فاصله زمانی)' },
  او: { category: 'particle', translationFa: 'یا', subtype: 'حرف عطف' },
  ام: { category: 'particle', translationFa: 'یا (در جمله پرسشی) / مادر', subtype: 'حرف عطف (أَمْ = یا در پرسش) یا اسم (أُمّ = مادر)', examTip: 'تفاوت با حرکت: أَمْ (با فتحه) = یا (در جمله پرسشی) | أُمّ (با ضمه و تشدید) = مادر.' },
  بل: { category: 'particle', translationFa: 'بلکه', subtype: 'حرف عطف / اضراب' },
  اذا: { category: 'particle', translationFa: 'هرگاه / اگر / آنگاه', subtype: 'ظرف شرط غیرجازم (إِذا + ماضی معمولاً به صورت مضارع/حال ترجمه می‌شود!)' },
  لو: { category: 'particle', translationFa: 'اگر (محال)', subtype: 'حرف شرط غیرجازم' },
  لولا: { category: 'particle', translationFa: 'اگر نبود / اگر نباشد', subtype: 'حرف شرط (اسم پس از آن مبتدا است و خبرش محذوف است)' },
  جدا: { category: 'noun', translationFa: 'بسیار / خیلی', subtype: 'مفعول مطلق / قید (جِدّاً)' },
  ايضا: { category: 'noun', translationFa: 'همچنین / نیز', subtype: 'قید / مفعول مطلق (أیضاً)' },
  كثيرا: { category: 'noun', translationFa: 'بسیار / فراوان', subtype: 'صفت / نائب مفعول مطلق' },
  قليلا: { category: 'noun', translationFa: 'اندکی / کم', subtype: 'صفت / نائب مفعول مطلق' },
  دائما: { category: 'noun', translationFa: 'همیشه', subtype: 'ظرف زمان / قید' },
  احيانا: { category: 'noun', translationFa: 'گاهی اوقات', subtype: 'ظرف زمان' },
  اليوم: { category: 'noun', translationFa: 'امروز', subtype: 'ظرف زمان معرفه' },
  غدا: { category: 'noun', translationFa: 'فردا', subtype: 'ظرف زمان (غَداً)' },
  امس: { category: 'noun', translationFa: 'دیروز', subtype: 'ظرف زمان مبنی بر کسر (أمسِ)' },
  الان: { category: 'noun', translationFa: 'اکنون / حالا', subtype: 'ظرف زمان (الآنَ)' },

  // اعداد اصلی و ترتیبی پرکاربرد در امتحان
  واحد: { category: 'number', translationFa: 'یک', subtype: 'عدد اصلی مفرد' },
  واحدة: { category: 'number', translationFa: 'یک (مؤنث)', subtype: 'عدد اصلی مفرد مؤنث', gender: 'مؤنث' },
  اثنان: { category: 'number', translationFa: 'دو', subtype: 'عدد اصلی مثنی' },
  اثنتان: { category: 'number', translationFa: 'دو (مؤنث)', subtype: 'عدد اصلی مثنی مؤنث', gender: 'مؤنث' },
  ثلاثة: { category: 'number', translationFa: 'سه', subtype: 'عدد اصلی (۳ تا ۱۰)', examTip: 'اعداد ۳ تا ۱۰ معدودشان جمع مکسر/سالم و مجرور است و از نظر جنس برعکس معدود می‌آیند!' },
  ثلاث: { category: 'number', translationFa: 'سه', subtype: 'عدد اصلی' },
  اربعة: { category: 'number', translationFa: 'چهار', subtype: 'عدد اصلی' },
  اربع: { category: 'number', translationFa: 'چهار', subtype: 'عدد اصلی' },
  خمسة: { category: 'number', translationFa: 'پنج', subtype: 'عدد اصلی' },
  خمس: { category: 'number', translationFa: 'پنج', subtype: 'عدد اصلی' },
  ستة: { category: 'number', translationFa: 'شش', subtype: 'عدد اصلی' },
  ست: { category: 'number', translationFa: 'شش', subtype: 'عدد اصلی' },
  سبعة: { category: 'number', translationFa: 'هفت', subtype: 'عدد اصلی' },
  سبع: { category: 'number', translationFa: 'هفت', subtype: 'عدد اصلی' },
  ثمانية: { category: 'number', translationFa: 'هشت', subtype: 'عدد اصلی' },
  تسعة: { category: 'number', translationFa: 'نه', subtype: 'عدد اصلی' },
  عشرة: { category: 'number', translationFa: 'ده', subtype: 'عدد اصلی' },
  عشر: { category: 'number', translationFa: 'ده', subtype: 'عدد اصلی' },
  مائة: { category: 'number', translationFa: 'صد', subtype: 'عدد اصلی' },
  الف: { category: 'number', translationFa: 'هزار', subtype: 'عدد اصلی' },
  الاول: { category: 'number', translationFa: 'اول / نخستین', subtype: 'عدد ترتیبی' },
  الاولي: { category: 'number', translationFa: 'اول / نخستین (مؤنث)', subtype: 'عدد ترتیبی مؤنث', gender: 'مؤنث' },
  الثاني: { category: 'number', translationFa: 'دوم', subtype: 'عدد ترتیبی' },
  الثالث: { category: 'number', translationFa: 'سوم', subtype: 'عدد ترتیبی' },
  الرابع: { category: 'number', translationFa: 'چهارم', subtype: 'عدد ترتیبی' },
  الخامس: { category: 'number', translationFa: 'پنجم', subtype: 'عدد ترتیبی' },

  // اسم‌های بسیار پرکاربرد امتحانات عربی (هفتم تا دوازدهم)
  الله: { category: 'noun', translationFa: 'خداوند', subtype: 'اسم جلاله (معرفه)' },
  رب: { category: 'noun', translationFa: 'پروردگار', subtype: 'اسم جامد' },
  كتاب: { category: 'noun', translationFa: 'کتاب', subtype: 'اسم جامد', gender: 'مذکر' },
  كتب: { category: 'noun', translationFa: 'کتاب‌ها', subtype: 'جمع مکسر (مفرد: کِتاب)', numberLabel: 'جمع مکسر' },
  قلم: { category: 'noun', translationFa: 'قلم / خودکار', subtype: 'اسم جامد' },
  اقلام: { category: 'noun', translationFa: 'قلم‌ها', subtype: 'جمع مکسر (مفرد: قَلَم)', numberLabel: 'جمع مکسر' },
  مدرسة: { category: 'noun', translationFa: 'مدرسه', subtype: 'اسم مکان (مفرد مؤنث)', gender: 'مؤنث' },
  مدارس: { category: 'noun', translationFa: 'مدارس / مدرسه‌ها', subtype: 'جمع مکسر (مفرد: مَدرَسَة)', numberLabel: 'جمع مکسر' },
  طالب: { category: 'noun', translationFa: 'دانش‌آموز / دانشجو', subtype: 'اسم فاعل (از ط ل ب)' },
  طالبة: { category: 'noun', translationFa: 'دانش‌آموز دختر / دانشجوی دختر', subtype: 'اسم فاعل مؤنث', gender: 'مؤنث' },
  طلاب: { category: 'noun', translationFa: 'دانش‌آموزان / دانشجویان', subtype: 'جمع مکسر (مفرد: طالِب)', numberLabel: 'جمع مکسر' },
  تلميذ: { category: 'noun', translationFa: 'دانش‌آموز', subtype: 'اسم جامد' },
  تلميذة: { category: 'noun', translationFa: 'دانش‌آموز دختر', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  تلاميذ: { category: 'noun', translationFa: 'دانش‌آموزان', subtype: 'جمع مکسر (مفرد: تِلمیذ)', numberLabel: 'جمع مکسر' },
  معلم: { category: 'noun', translationFa: 'آموزگار / معلم', subtype: 'اسم فاعل باب تفعیل (از ع ل م)' },
  معلمة: { category: 'noun', translationFa: 'آموزگار خانم', subtype: 'اسم فاعل باب تفعیل (مؤنث)', gender: 'مؤنث' },
  استاذ: { category: 'noun', translationFa: 'استاد', subtype: 'اسم جامد' },
  صف: { category: 'noun', translationFa: 'کلاس / ردیف', subtype: 'اسم جامد' },
  علم: { category: 'noun', translationFa: 'دانش / علم', subtype: 'مصدر ثلاثی / اسم معنی' },
  علوم: { category: 'noun', translationFa: 'دانش‌ها / علوم', subtype: 'جمع مکسر (مفرد: عِلْم)', numberLabel: 'جمع مکسر' },
  عالم: { category: 'noun', translationFa: 'دانشمند / جهان', subtype: 'اسم فاعل (عالِم) یا اسم جامد (عالَم)' },
  علماء: { category: 'noun', translationFa: 'دانشمندان', subtype: 'جمع مکسر (مفرد: عالِم)', numberLabel: 'جمع مکسر' },
  جهل: { category: 'noun', translationFa: 'نادانی', subtype: 'اسم / مصدر' },
  جاهل: { category: 'noun', translationFa: 'نادان', subtype: 'اسم فاعل' },
  بيت: { category: 'noun', translationFa: 'خانه', subtype: 'اسم جامد' },
  بيوت: { category: 'noun', translationFa: 'خانه‌ها', subtype: 'جمع مکسر (مفرد: بَیت)', numberLabel: 'جمع مکسر' },
  دار: { category: 'noun', translationFa: 'خانه / سرا', subtype: 'اسم مؤنث سماعی', gender: 'مؤنث' },
  اب: { category: 'noun', translationFa: 'پدر', subtype: 'از اسماء خمسه (أب، أخ، حَم، فو، ذو)' },
  اخ: { category: 'noun', translationFa: 'برادر', subtype: 'از اسماء خمسه' },
  اخت: { category: 'noun', translationFa: 'خواهر', subtype: 'اسم مؤنث حقیقی', gender: 'مؤنث' },
  ولد: { category: 'noun', translationFa: 'فرزند / پسر', subtype: 'اسم جامد' },
  اولاد: { category: 'noun', translationFa: 'فرزندان', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  بنت: { category: 'noun', translationFa: 'دختر', subtype: 'اسم مؤنث حقیقی', gender: 'مؤنث' },
  بنات: { category: 'noun', translationFa: 'دختران', subtype: 'جمع مؤنث', gender: 'مؤنث', numberLabel: 'جمع مؤنث سالم' },
  رجل: { category: 'noun', translationFa: 'مرد', subtype: 'اسم جامد' },
  رجال: { category: 'noun', translationFa: 'مردان', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  امراة: { category: 'noun', translationFa: 'زن', subtype: 'اسم مؤنث حقیقی', gender: 'مؤنث' },
  نساء: { category: 'noun', translationFa: 'زنان', subtype: 'اسم جمع مؤنث', gender: 'مؤنث', numberLabel: 'جمع مکسر' },
  انسان: { category: 'noun', translationFa: 'انسان', subtype: 'اسم جامد' },
  ناس: { category: 'noun', translationFa: 'مردم', subtype: 'اسم جمع' },
  صديق: { category: 'noun', translationFa: 'دوست', subtype: 'صفت مشبهه' },
  اصدقاء: { category: 'noun', translationFa: 'دوستان', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  عدو: { category: 'noun', translationFa: 'دشمن', subtype: 'اسم / صفت' },
  حق: { category: 'noun', translationFa: 'حق / درست / راستی', subtype: 'اسم / صفت' },
  باطل: { category: 'noun', translationFa: 'نادرست / باطل', subtype: 'اسم فاعل' },
  خير: { category: 'noun', translationFa: 'خوبی / بهتر', subtype: 'اسم تفضیل سماعی / اسم' },
  شر: { category: 'noun', translationFa: 'بدی / بدتر', subtype: 'اسم تفضیل سماعی / اسم' },
  عمل: { category: 'noun', translationFa: 'کار / عمل', subtype: 'اسم / مصدر' },
  اعمال: { category: 'noun', translationFa: 'کارها / اعمال', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  واجب: { category: 'noun', translationFa: 'تکلیف / وظیفه / واجب', subtype: 'اسم فاعل' },
  امتحان: { category: 'noun', translationFa: 'آزمون / امتحان', subtype: 'مصدر باب افتعال' },
  درس: { category: 'noun', translationFa: 'درس', subtype: 'اسم / مصدر' },
  دروس: { category: 'noun', translationFa: 'درس‌ها', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  سماء: { category: 'noun', translationFa: 'آسمان', subtype: 'اسم مؤنث سماعی', gender: 'مؤنث' },
  ارض: { category: 'noun', translationFa: 'زمین', subtype: 'اسم مؤنث سماعی', gender: 'مؤنث' },
  شمس: { category: 'noun', translationFa: 'خورشید', subtype: 'اسم مؤنث سماعی', gender: 'مؤنث' },
  قمر: { category: 'noun', translationFa: 'ماه', subtype: 'اسم مذکر' },
  ماء: { category: 'noun', translationFa: 'آب', subtype: 'اسم جامد' },
  نار: { category: 'noun', translationFa: 'آتش', subtype: 'اسم مؤنث سماعی', gender: 'مؤنث' },
  شجرة: { category: 'noun', translationFa: 'درخت', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  اشجار: { category: 'noun', translationFa: 'درختان', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  زهرة: { category: 'noun', translationFa: 'گل', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  حديقة: { category: 'noun', translationFa: 'باغ / بوستان', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  طريق: { category: 'noun', translationFa: 'راه / مسیر', subtype: 'اسم جامد' },
  مدينة: { category: 'noun', translationFa: 'شهر', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  مدن: { category: 'noun', translationFa: 'شهرها', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  قرية: { category: 'noun', translationFa: 'روستا', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  بلد: { category: 'noun', translationFa: 'شهر / سرزمین', subtype: 'اسم جامد' },
  وطن: { category: 'noun', translationFa: 'میهن / وطن', subtype: 'اسم جامد' },
  قلب: { category: 'noun', translationFa: 'دل / قلب', subtype: 'اسم جامد' },
  قلوب: { category: 'noun', translationFa: 'دل‌ها', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  عين: { category: 'noun', translationFa: 'چشم / چشمه', subtype: 'اسم مؤنث سماعی', gender: 'مؤنث' },
  يد: { category: 'noun', translationFa: 'دست', subtype: 'اسم مؤنث سماعی', gender: 'مؤنث' },
  لسان: { category: 'noun', translationFa: 'زبان', subtype: 'اسم جامد' },
  نفس: { category: 'noun', translationFa: 'جان / خود / نفس', subtype: 'اسم مؤنث سماعی', gender: 'مؤنث' },
  روح: { category: 'noun', translationFa: 'روح / جان', subtype: 'اسم' },
  حياة: { category: 'noun', translationFa: 'زندگی', subtype: 'اسم مؤنث', gender: 'مؤنث' },
  موت: { category: 'noun', translationFa: 'مرگ', subtype: 'اسم / مصدر' },
  دين: { category: 'noun', translationFa: 'دین / آیین', subtype: 'اسم' },
  دنيا: { category: 'noun', translationFa: 'دنیا / جهان', subtype: 'اسم مؤنث (مقصور)', gender: 'مؤنث' },
  اخرة: { category: 'noun', translationFa: 'آخرت / جهان پسین', subtype: 'اسم مؤنث', gender: 'مؤنث' },
  يوم: { category: 'noun', translationFa: 'روز', subtype: 'اسم / ظرف زمان' },
  ايام: { category: 'noun', translationFa: 'روزها', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  سنة: { category: 'noun', translationFa: 'سال', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  شهر: { category: 'noun', translationFa: 'ماه (سال)', subtype: 'اسم / ظرف' },
  ساعة: { category: 'noun', translationFa: 'ساعت / لحظه', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  ليل: { category: 'noun', translationFa: 'شب', subtype: 'اسم زمان' },
  نهار: { category: 'noun', translationFa: 'روز (روشنایی)', subtype: 'اسم زمان' },
  صباح: { category: 'noun', translationFa: 'صبح / بامداد', subtype: 'اسم زمان' },
  مساء: { category: 'noun', translationFa: 'شامگاه / عصر', subtype: 'اسم زمان' },
  كلام: { category: 'noun', translationFa: 'سخن / کلام', subtype: 'اسم' },
  كلمة: { category: 'noun', translationFa: 'کلمه / سخن', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  قصة: { category: 'noun', translationFa: 'داستان', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  حكمة: { category: 'noun', translationFa: 'حکمت / دانش', subtype: 'اسم مفرد مؤنث', gender: 'مؤنث' },
  جميل: { category: 'noun', translationFa: 'زیبا', subtype: 'صفت مشبهه' },
  جميلة: { category: 'noun', translationFa: 'زیبا (مؤنث)', subtype: 'صفت مشبهه مؤنث', gender: 'مؤنث' },
  كبير: { category: 'noun', translationFa: 'بزرگ', subtype: 'صفت مشبهه' },
  صغير: { category: 'noun', translationFa: 'کوچک', subtype: 'صفت مشبهه' },
  جديد: { category: 'noun', translationFa: 'جدید / نو', subtype: 'صفت مشبهه' },
  قديم: { category: 'noun', translationFa: 'قدیمی / کهنه', subtype: 'صفت مشبهه' },
  سعيد: { category: 'noun', translationFa: 'خوشبخت / شاد', subtype: 'صفت مشبهه' },
  حزين: { category: 'noun', translationFa: 'غمگین', subtype: 'صفت مشبهه' },
  صادق: { category: 'noun', translationFa: 'راستگو', subtype: 'اسم فاعل' },
  كاذب: { category: 'noun', translationFa: 'دروغگو', subtype: 'اسم فاعل' },
  مجتهد: { category: 'noun', translationFa: 'کوشا / پرتلاش', subtype: 'اسم فاعل باب افتعال' },
  فائز: { category: 'noun', translationFa: 'پیروز / رستگار', subtype: 'اسم فاعل' },
  ناجح: { category: 'noun', translationFa: 'موفق', subtype: 'اسم فاعل' },
  مسلم: { category: 'noun', translationFa: 'مسلمان', subtype: 'اسم فاعل باب إفعال' },
  مؤمن: { category: 'noun', translationFa: 'باایمان / مؤمن', subtype: 'اسم فاعل باب إفعال' },
  مظلوم: { category: 'noun', translationFa: 'ستم‌دیده', subtype: 'اسم مفعول' },
  محبوب: { category: 'noun', translationFa: 'دوست‌داشتنی / محبوب', subtype: 'اسم مفعول' },
  مكتوب: { category: 'noun', translationFa: 'نوشته‌شده / نامه', subtype: 'اسم مفعول' },
  معلوم: { category: 'noun', translationFa: 'دانسته‌شده / آشکار', subtype: 'اسم مفعول' },
  مسرور: { category: 'noun', translationFa: 'خوشحال / شادمان', subtype: 'اسم مفعول' },
  طعام: { category: 'noun', translationFa: 'خوراک / غذا', subtype: 'اسم' },
  خبز: { category: 'noun', translationFa: 'نان', subtype: 'اسم' },
  فاكهة: { category: 'noun', translationFa: 'میوه', subtype: 'اسم مؤنث', gender: 'مؤنث' },
  حليب: { category: 'noun', translationFa: 'شیر', subtype: 'اسم' },
  نجاح: { category: 'noun', translationFa: 'موفقیت', subtype: 'مصدر' },
  امل: { category: 'noun', translationFa: 'امید / آرزو', subtype: 'اسم' },
  محبة: { category: 'noun', translationFa: 'محبت / دوستی', subtype: 'مصدر میمی مؤنث', gender: 'مؤنث' },
  سلام: { category: 'noun', translationFa: 'سلام / آرامش / صلح', subtype: 'اسم' },
  حرب: { category: 'noun', translationFa: 'جنگ', subtype: 'اسم مؤنث سماعی', gender: 'مؤنث' },
  مال: { category: 'noun', translationFa: 'دارایی / ثروت / پول', subtype: 'اسم' },
  اموال: { category: 'noun', translationFa: 'دارایی‌ها', subtype: 'جمع مکسر', numberLabel: 'جمع مکسر' },
  فقير: { category: 'noun', translationFa: 'تنگدست / نیازمند', subtype: 'صفت مشبهه' },
  غني: { category: 'noun', translationFa: 'بی‌نیاز / ثروتمند', subtype: 'صفت مشبهه' },
  عزيز: { category: 'noun', translationFa: 'گرامی / سربلند', subtype: 'صفت مشبهه' },
  ذليل: { category: 'noun', translationFa: 'خوار / سرافکنده', subtype: 'صفت مشبهه' },
  حكيم: { category: 'noun', translationFa: 'دانا / حکیم', subtype: 'صفت مشبهه' },
  رحيم: { category: 'noun', translationFa: 'مهربان', subtype: 'صفت مشبهه' },
  كريم: { category: 'noun', translationFa: 'بخشنده / بزرگوار', subtype: 'صفت مشبهه' },
  مفيد: { category: 'noun', translationFa: 'سودمند / مفید', subtype: 'اسم فاعل باب إفعال' },
  نور: { category: 'noun', translationFa: 'روشنایی / نور', subtype: 'اسم' },
  ظلام: { category: 'noun', translationFa: 'تاریکی', subtype: 'اسم' },
  مفتاح: { category: 'noun', translationFa: 'کلید', subtype: 'اسم آلت (مِفعال)' },
  مصباح: { category: 'noun', translationFa: 'چراغ', subtype: 'اسم آلت (مِفعال)' },
};

const NORMALIZED_FIXED_LEXICON = new Map<string, LexiconWordMeta>(
  Object.entries(FIXED_LEXICON).map(([k, v]) => [normalizeArabicText(k), v])
);

const NORMALIZED_SPECIAL_VERB_ENTRIES = SPECIAL_VERB_ENTRIES.map((sp) => ({
  ...sp,
  exactForms: sp.exactForms
    ? Object.fromEntries(
        Object.entries(sp.exactForms).map(([k, v]) => [normalizeArabicText(k), v])
      )
    : undefined,
}));

const VERB_BY_ROOT = new Map<string, ArabicVerbLexiconEntry>(
  VERB_LEXICON.map((v) => [normalizeArabicText(v.root), v])
);

const ATTACHED_PRONOUNS: ArabicAttachedPronoun[] = [
  {
    suffix: 'كما',
    label: 'ضمیر متصل «ـکُما» (شما دو نفر)',
    meaningFa: 'شما دو نفر',
    roleWithVerb: 'مفعول به (شما دو نفر را)',
    roleWithNoun: 'مضاف‌الیه (مالِ شما دو نفر)',
    roleWithPrep: 'مجرور به حرف جر (برای/به شما دو نفر)',
  },
  {
    suffix: 'هما',
    label: 'ضمیر متصل «ـهُما» (آن دو نفر)',
    meaningFa: 'آن دو نفر',
    roleWithVerb: 'مفعول به (آن دو را)',
    roleWithNoun: 'مضاف‌الیه (مالِ آن دو نفر)',
    roleWithPrep: 'مجرور به حرف جر (برای/به آن دو نفر)',
  },
  {
    suffix: 'هم',
    label: 'ضمیر متصل «ـهُم» (آن‌ها / ایشان)',
    meaningFa: 'آن‌ها / ایشان',
    roleWithVerb: 'مفعول به (ایشان را)',
    roleWithNoun: 'مضاف‌الیه (شان / ایشان)',
    roleWithPrep: 'مجرور به حرف جر (برایشان)',
  },
  {
    suffix: 'هن',
    label: 'ضمیر متصل «ـهُنَّ» (آن زنان)',
    meaningFa: 'آن زنان',
    roleWithVerb: 'مفعول به (آن زنان را)',
    roleWithNoun: 'مضاف‌الیه (آن زنان)',
    roleWithPrep: 'مجرور به حرف جر (برای آن زنان)',
  },
  {
    suffix: 'كم',
    label: 'ضمیر متصل «ـکُم» (شما)',
    meaningFa: 'شما',
    roleWithVerb: 'مفعول به (شما را)',
    roleWithNoun: 'مضاف‌الیه (تان / شما)',
    roleWithPrep: 'مجرور به حرف جر (برایتان)',
  },
  {
    suffix: 'كن',
    label: 'ضمیر متصل «ـکُنَّ» (شما زنان)',
    meaningFa: 'شما زنان',
    roleWithVerb: 'مفعول به (شما زنان را)',
    roleWithNoun: 'مضاف‌الیه (شما زنان)',
    roleWithPrep: 'مجرور به حرف جر (برای شما زنان)',
  },
  {
    suffix: 'ني',
    label: 'ضمیر متصل «ـني» (مرا — نون وقایه + یاء متکلم)',
    meaningFa: 'من / مرا',
    roleWithVerb: 'مفعول به (مرا)',
    roleWithNoun: 'مضاف‌الیه',
    roleWithPrep: 'مجرور به حرف جر',
  },
  {
    suffix: 'نا',
    label: 'ضمیر متصل «ـنا» (ما)',
    meaningFa: 'ما',
    roleWithVerb: 'مفعول به (ما را)',
    roleWithNoun: 'مضاف‌الیه (مان / ما)',
    roleWithPrep: 'مجرور به حرف جر (برایمان)',
  },
  {
    suffix: 'ها',
    label: 'ضمیر متصل «ـها» (او مؤنث / جمع بی‌جان)',
    meaningFa: 'او (مؤنث) / آن',
    roleWithVerb: 'مفعول به (او را / آن را)',
    roleWithNoun: 'مضاف‌الیه (ش / او)',
    roleWithPrep: 'مجرور به حرف جر (برایش / به آن)',
  },
  {
    suffix: 'ه',
    label: 'ضمیر متصل «ـهُ» (او مذکر / آن)',
    meaningFa: 'او / آن',
    roleWithVerb: 'مفعول به (او را / آن را)',
    roleWithNoun: 'مضاف‌الیه (ش / او)',
    roleWithPrep: 'مجرور به حرف جر (برایش / به او)',
  },
  {
    suffix: 'ك',
    label: 'ضمیر متصل «ـکَ / ـکِ» (تو)',
    meaningFa: 'تو',
    roleWithVerb: 'مفعول به (تو را)',
    roleWithNoun: 'مضاف‌الیه (ت / تو)',
    roleWithPrep: 'مجرور به حرف جر (برایت / به تو)',
  },
  {
    suffix: 'ي',
    label: 'ضمیر متصل «ـي» (من — یاء متکلم)',
    meaningFa: 'من',
    roleWithVerb: 'مفعول به',
    roleWithNoun: 'مضاف‌الیه (م / من)',
    roleWithPrep: 'مجرور به حرف جر (برایم / به من)',
  },
];

// ============================================================================
// 3. CONJUGATION GENERATOR FOR ALL 14 SIGHAHS (NO AI)
// ============================================================================

export function buildVerbConjugationTable(
  rootRaw: string,
  babId: ArabicBabId,
  lexicon?: ArabicVerbLexiconEntry
): VerbConjugationRow[] {
  const root = normalizeArabicText(rootRaw);
  const chars = Array.from(root);
  const f = chars[0] || 'ف';
  const a = chars[1] || 'ع';
  const l = chars[2] || 'ل';

  const madiEye = lexicon?.madiPatternVowel || 'a';
  const mudariEye = lexicon?.mudariEyeVowel || 'a';
  const eyeMadiMark = madiEye === 'i' ? KASRA : madiEye === 'u' ? DAMMA : FATHA;
  const eyeMudariMark = mudariEye === 'i' ? KASRA : mudariEye === 'u' ? DAMMA : FATHA;

  let madiBase = '';
  let mudariStem = '';
  let mudariPrefixMark = FATHA;
  let amrStem = '';

  switch (babId) {
    case 'mujarrad': {
      madiBase = `${f}${FATHA}${a}${eyeMadiMark}${l}`;
      mudariStem = `${f}${SUKUN}${a}${eyeMudariMark}${l}`;
      mudariPrefixMark = FATHA;
      const hamzaMark = mudariEye === 'u' ? DAMMA : KASRA;
      amrStem = `ا${hamzaMark}${f}${SUKUN}${a}${eyeMudariMark}${l}`;
      break;
    }
    case 'ifal': {
      madiBase = `أ${FATHA}${f}${SUKUN}${a}${FATHA}${l}`;
      mudariStem = `${f}${SUKUN}${a}${KASRA}${l}`;
      mudariPrefixMark = DAMMA;
      amrStem = `أ${FATHA}${f}${SUKUN}${a}${KASRA}${l}`;
      break;
    }
    case 'tafil': {
      madiBase = `${f}${FATHA}${a}${SHADDA}${FATHA}${l}`;
      mudariStem = `${f}${FATHA}${a}${SHADDA}${KASRA}${l}`;
      mudariPrefixMark = DAMMA;
      amrStem = `${f}${FATHA}${a}${SHADDA}${KASRA}${l}`;
      break;
    }
    case 'mufaala': {
      madiBase = `${f}${FATHA}ا${a}${FATHA}${l}`;
      mudariStem = `${f}${FATHA}ا${a}${KASRA}${l}`;
      mudariPrefixMark = DAMMA;
      amrStem = `${f}${FATHA}ا${a}${KASRA}${l}`;
      break;
    }
    case 'tafaul': {
      madiBase = `ت${FATHA}${f}${FATHA}${a}${SHADDA}${FATHA}${l}`;
      mudariStem = `ت${FATHA}${f}${FATHA}${a}${SHADDA}${FATHA}${l}`;
      mudariPrefixMark = FATHA;
      amrStem = `ت${FATHA}${f}${FATHA}${a}${SHADDA}${FATHA}${l}`;
      break;
    }
    case 'tafaaul': {
      madiBase = `ت${FATHA}${f}${FATHA}ا${a}${FATHA}${l}`;
      mudariStem = `ت${FATHA}${f}${FATHA}ا${a}${FATHA}${l}`;
      mudariPrefixMark = FATHA;
      amrStem = `ت${FATHA}${f}${FATHA}ا${a}${FATHA}${l}`;
      break;
    }
    case 'infial': {
      madiBase = `ا${KASRA}ن${SUKUN}${f}${FATHA}${a}${FATHA}${l}`;
      mudariStem = `ن${SUKUN}${f}${FATHA}${a}${KASRA}${l}`;
      mudariPrefixMark = FATHA;
      amrStem = `ا${KASRA}ن${SUKUN}${f}${FATHA}${a}${KASRA}${l}`;
      break;
    }
    case 'iftial': {
      madiBase = `ا${KASRA}${f}${SUKUN}ت${FATHA}${a}${FATHA}${l}`;
      mudariStem = `${f}${SUKUN}ت${FATHA}${a}${KASRA}${l}`;
      mudariPrefixMark = FATHA;
      amrStem = `ا${KASRA}${f}${SUKUN}ت${FATHA}${a}${KASRA}${l}`;
      break;
    }
    case 'istifal': {
      madiBase = `ا${KASRA}س${SUKUN}ت${FATHA}${f}${SUKUN}${a}${FATHA}${l}`;
      mudariStem = `س${SUKUN}ت${FATHA}${f}${SUKUN}${a}${KASRA}${l}`;
      mudariPrefixMark = FATHA;
      amrStem = `ا${KASRA}س${SUKUN}ت${FATHA}${f}${SUKUN}${a}${KASRA}${l}`;
      break;
    }
  }

  const madiEndings = [
    FATHA,
    `${FATHA}ا`,
    `${DAMMA}وا`,
    `${FATHA}ت${SUKUN}`,
    `${FATHA}تا`,
    `${SUKUN}ن${FATHA}`,
    `${SUKUN}ت${FATHA}`,
    `${SUKUN}ت${DAMMA}ما`,
    `${SUKUN}ت${DAMMA}م`,
    `${SUKUN}ت${KASRA}`,
    `${SUKUN}ت${DAMMA}ما`,
    `${SUKUN}ت${DAMMA}ن${SHADDA}${FATHA}`,
    `${SUKUN}ت${DAMMA}`,
    `${SUKUN}نا`,
  ];

  const mudariConfigs: { p: string; e: string }[] = [
    { p: 'ي', e: DAMMA },
    { p: 'ي', e: `${FATHA}انِ` },
    { p: 'ي', e: `${DAMMA}ونَ` },
    { p: 'ت', e: DAMMA },
    { p: 'ت', e: `${FATHA}انِ` },
    { p: 'ي', e: `${SUKUN}نَ` },
    { p: 'ت', e: DAMMA },
    { p: 'ت', e: `${FATHA}انِ` },
    { p: 'ت', e: `${DAMMA}ونَ` },
    { p: 'ت', e: `${KASRA}ينَ` },
    { p: 'ت', e: `${FATHA}انِ` },
    { p: 'ت', e: `${SUKUN}نَ` },
    { p: 'أ', e: DAMMA },
    { p: 'ن', e: DAMMA },
  ];

  const amrConfigs: string[] = [
    `لِی${mudariPrefixMark}${mudariStem}${SUKUN}`, // 1 امر غایب
    `لِی${mudariPrefixMark}${mudariStem}${FATHA}ا`, // 2
    `لِی${mudariPrefixMark}${mudariStem}${DAMMA}وا`, // 3
    `لِت${mudariPrefixMark}${mudariStem}${SUKUN}`, // 4
    `لِت${mudariPrefixMark}${mudariStem}${FATHA}ا`, // 5
    `لِی${mudariPrefixMark}${mudariStem}${SUKUN}نَ`, // 6
    `${amrStem}${SUKUN}`, // 7 امر حاضر
    `${amrStem}${FATHA}ا`, // 8
    `${amrStem}${DAMMA}وا`, // 9
    `${amrStem}${KASRA}ي`, // 10
    `${amrStem}${FATHA}ا`, // 11
    `${amrStem}${SUKUN}نَ`, // 12
    `لِأ${mudariPrefixMark}${mudariStem}${SUKUN}`, // 13
    `لِن${mudariPrefixMark}${mudariStem}${SUKUN}`, // 14
  ];

  return SIGHAH_META.map((meta, idx) => ({
    sighahNo: meta.no,
    sighahLabel: meta.label,
    pronounFa: meta.pronounFa,
    madi: `${madiBase}${madiEndings[idx]}`,
    mudari: `${mudariConfigs[idx].p}${mudariPrefixMark}${mudariStem}${mudariConfigs[idx].e}`,
    amrOrNahy: amrConfigs[idx],
  }));
}

// ============================================================================
// 4. PERSIAN EXAM TRANSLATION BUILDER FOR VERBS
// ============================================================================

function formatPersianVerbTranslation(params: {
  tense: ArabicVerbAnalysis['tense'];
  voice: 'active' | 'passive';
  polarity: 'affirmative' | 'negative';
  sighahNo: number;
  babId: ArabicBabId;
  lexicon?: ArabicVerbLexiconEntry;
  special?: SpecialVerbForm;
  attachedPronoun?: ArabicAttachedPronoun | null;
  precedingParticle?: string;
}): string {
  const { tense, voice, polarity, sighahNo, babId, lexicon, special, attachedPronoun, precedingParticle } =
    params;
  const meta = SIGHAH_META[sighahNo - 1] || SIGHAH_META[0];

  let madiBase = special?.madiFa || lexicon?.madiMeaning || 'انجام داد';
  let mudariStem = special?.mudariStemFa || lexicon?.mudariStem || 'انجام ده';
  let amrStem = special?.amrFa || '';

  if (lexicon?.mazidMeanings?.[babId]) {
    const bm = lexicon.mazidMeanings[babId]!;
    madiBase = bm.madi;
    mudariStem = bm.mudari;
  } else if (!special && babId !== 'mujarrad' && lexicon) {
    // Helpful rule-based bab adjustment when specific bab meaning wasn't explicitly listed
    if (babId === 'ifal') {
      madiBase = `${lexicon.nounMeaning} داد / کرد`;
      mudariStem = `${lexicon.mudariStem}`;
    } else if (babId === 'istifal') {
      madiBase = `درخواستِ ${lexicon.nounMeaning} کرد`;
      mudariStem = `درخواستِ ${lexicon.nounMeaning} کن`;
    }
  }

  if (voice === 'passive') {
    madiBase = special?.passiveMadiFa || lexicon?.passiveMadi || 'انجام داده شد';
    mudariStem = lexicon?.passiveMudariStem || 'انجام داده شو';
  }

  const primaryMadiBase = madiBase.split('/')[0].trim();
  const primaryMudariStem = mudariStem.split('/')[0].trim();

  // Handle compound Persian stems (e.g. "یاری کن" -> stem "یاری کن", past "یاری کرد")
  const buildPast = (neg: boolean, naqli = false) => {
    const words = primaryMadiBase.split(' ').filter(Boolean);
    const lastWord = words[words.length - 1] || primaryMadiBase;
    const prefixParts = words.slice(0, -1).join(' ');
    const negPrefix = neg ? 'ن' : '';
    const conjugatedLast = naqli
      ? `${negPrefix}${lastWord}ه ${['ام', 'ایم', 'اید', 'اند', 'ای', 'است'][
          sighahNo === 13
            ? 0
            : sighahNo === 14
              ? 1
              : [8, 9, 11, 12].includes(sighahNo)
                ? 2
                : [2, 3, 5, 6].includes(sighahNo)
                  ? 3
                  : [7, 10].includes(sighahNo)
                    ? 4
                    : 5
        ]}`
      : `${negPrefix}${lastWord}${meta.persianPastEnding}`;
    return prefixParts ? `${prefixParts} ${conjugatedLast}` : conjugatedLast;
  };

  const buildPresent = (mode: 'indicative' | 'subjunctive' | 'future', neg: boolean) => {
    const words = primaryMudariStem.split(' ').filter(Boolean);
    const lastWord = words[words.length - 1] || primaryMudariStem;
    const prefixParts = words.slice(0, -1).join(' ');
    let conjugated = '';
    if (mode === 'future') {
      const khahEndings =
        sighahNo === 13
          ? 'م'
          : sighahNo === 14
            ? 'یم'
            : [7, 10].includes(sighahNo)
              ? 'ی'
              : [8, 9, 11, 12].includes(sighahNo)
                ? 'ید'
                : [2, 3, 5, 6].includes(sighahNo)
                  ? 'ند'
                  : 'د';
      const aux = `${neg ? 'هرگز نخواه' : 'خواه'}${khahEndings}`;
      const pastWords = primaryMadiBase.split(' ').filter(Boolean);
      return `${aux} ${pastWords.join(' ')}`;
    }

    if (mode === 'subjunctive') {
      const subjPrefix = neg ? 'ن' : prefixParts ? '' : 'ب';
      conjugated = `${subjPrefix}${lastWord}${meta.persianPresentEnding}`;
    } else {
      const indPrefix = neg ? 'نمی‌' : 'می‌';
      conjugated = `${indPrefix}${lastWord}${meta.persianPresentEnding}`;
    }
    return prefixParts ? `${prefixParts} ${conjugated}` : conjugated;
  };

  const buildImperative = (neg: boolean) => {
    if (amrStem && !neg && (sighahNo === 7 || sighahNo === 10)) {
      return amrStem;
    }
    const words = primaryMudariStem.split(' ').filter(Boolean);
    const lastWord = words[words.length - 1] || primaryMudariStem;
    const prefixParts = words.slice(0, -1).join(' ');
    const ending = [8, 9, 11, 12].includes(sighahNo)
      ? 'ید'
      : [2, 3, 5, 6].includes(sighahNo)
        ? 'ند'
        : [7, 10].includes(sighahNo)
          ? ''
          : sighahNo === 13
            ? 'م'
            : sighahNo === 14
              ? 'یم'
              : 'د';
    const noBeAux = new Set(['کن', 'شو', 'باش', 'ده', 'ورز', 'بمان', 'بخش']);
    const needBePrefix = !neg && (!prefixParts || !noBeAux.has(lastWord));
    const moodPrefix = neg ? 'ن' : needBePrefix ? 'ب' : '';
    const head =
      [1, 2, 3, 4, 5, 6, 13, 14].includes(sighahNo) && !neg ? 'باید ' : '';
    const verbStr = prefixParts
      ? `${prefixParts} ${moodPrefix}${lastWord}${ending}`
      : `${moodPrefix}${lastWord}${ending}`;
    return `${head}${verbStr}`;
  };

  let coreFa = '';
  if (tense === 'madi') {
    coreFa = buildPast(polarity === 'negative', precedingParticle === 'قد' || precedingParticle === 'لقد');
  } else if (tense === 'mudari-majzum' && precedingParticle === 'لم') {
    coreFa = buildPast(true, false);
  } else if (tense === 'mudari-majzum' && precedingParticle === 'لما') {
    coreFa = `هنوز ${buildPast(true, true)}`;
  } else if (tense === 'mustaqbal') {
    coreFa = buildPresent('future', polarity === 'negative');
  } else if (tense === 'mudari-mansub') {
    coreFa =
      precedingParticle === 'لن'
        ? buildPresent('future', true)
        : buildPresent('subjunctive', polarity === 'negative');
  } else if (tense === 'amr') {
    coreFa = buildImperative(false);
  } else if (tense === 'nahy') {
    coreFa = buildImperative(true);
  } else {
    coreFa = buildPresent('indicative', polarity === 'negative');
  }

  if (attachedPronoun) {
    const obj = attachedPronoun.roleWithVerb.replace(/^مفعول به \((.+)\)$/, '$1');
    return `${obj} ${coreFa}`;
  }
  return coreFa;
}

// ============================================================================
// 5. MORPHOLOGICAL VERB & NOUN PARSERS
// ============================================================================

function detectBabFromMadiStem(stem: string): { babId: ArabicBabId; root: string; wazn: string } | null {
  const chars = Array.from(stem);
  // Bab Istifal: استفعل (6 chars starting with است)
  if (chars.length === 6 && chars[0] === 'ا' && chars[1] === 'س' && chars[2] === 'ت') {
    return { babId: 'istifal', root: chars.slice(3).join(''), wazn: 'اِستَفعَلَ' };
  }
  // Bab Infial: انفعل (5 chars starting with ان)
  if (chars.length === 5 && chars[0] === 'ا' && chars[1] === 'ن') {
    return { babId: 'infial', root: chars.slice(2).join(''), wazn: 'اِنفَعَلَ' };
  }
  // Bab Iftial: افتعل (5 chars: ا + F + ت + A + L)
  if (chars.length === 5 && chars[0] === 'ا' && chars[2] === 'ت') {
    return { babId: 'iftial', root: `${chars[1]}${chars[3]}${chars[4]}`, wazn: 'اِفتَعَلَ' };
  }
  // Bab Tafaul / Tafaaul: تفعل / تفاعل
  if (chars.length === 5 && chars[0] === 'ت' && chars[2] === 'ا') {
    return { babId: 'tafaaul', root: `${chars[1]}${chars[3]}${chars[4]}`, wazn: 'تَفاعَلَ' };
  }
  if (chars.length === 4 && chars[0] === 'ت') {
    return { babId: 'tafaul', root: chars.slice(1).join(''), wazn: 'تَفَعَّلَ' };
  }
  // Bab Mufaala: فاعل (4 chars with ا at idx 1)
  if (chars.length === 4 && chars[1] === 'ا') {
    return { babId: 'mufaala', root: `${chars[0]}${chars[2]}${chars[3]}`, wazn: 'فاعَلَ' };
  }
  // Bab Ifal: افعل (4 chars starting with ا)
  if (chars.length === 4 && chars[0] === 'ا') {
    return { babId: 'ifal', root: chars.slice(1).join(''), wazn: 'أَفعَلَ' };
  }
  // 3 chars: either Thulathi Mujarrad OR Bab Tafil (فَعَّلَ without shadda typed)
  if (chars.length === 3) {
    return { babId: 'mujarrad', root: stem, wazn: 'فَعَلَ' };
  }
  return null;
}

function detectBabFromMudariStem(
  stem: string,
  hasDammaPrefix: boolean,
  hasShaddaOnEye: boolean
): { babId: ArabicBabId; root: string; wazn: string } | null {
  const chars = Array.from(stem);
  // استفعل -> ستفعل (6 chars starting with ست)
  if (chars.length === 6 && chars[0] === 'س' && chars[1] === 'ت') {
    return { babId: 'istifal', root: chars.slice(2).join(''), wazn: 'یَستَفعِلُ' };
  }
  // انفعل -> نفعل (4 chars starting with ن)
  if (chars.length === 4 && chars[0] === 'ن') {
    return { babId: 'infial', root: chars.slice(1).join(''), wazn: 'یَنفَعِلُ' };
  }
  // افتعل -> فتعل (4 chars with ت at idx 1)
  if (chars.length === 4 && chars[1] === 'ت') {
    return { babId: 'iftial', root: `${chars[0]}${chars[2]}${chars[3]}`, wazn: 'یَفتَعِلُ' };
  }
  // تفاعل -> تفاعل (5 chars: ت + F + ا + A + L)
  if (chars.length === 5 && chars[0] === 'ت' && chars[2] === 'ا') {
    return { babId: 'tafaaul', root: `${chars[1]}${chars[3]}${chars[4]}`, wazn: 'یَتَفاعَلُ' };
  }
  // تفعل -> تفعل (4 chars starting with ت)
  if (chars.length === 4 && chars[0] === 'ت') {
    return { babId: 'tafaul', root: chars.slice(1).join(''), wazn: 'یَتَفَعَّلُ' };
  }
  // مفاعلة -> فاعل (4 chars with ا at idx 1)
  if (chars.length === 4 && chars[1] === 'ا') {
    return { babId: 'mufaala', root: `${chars[0]}${chars[2]}${chars[3]}`, wazn: 'یُفاعِلُ' };
  }
  // 3 chars: Mujarrad, Ifal (یُفعِلُ), or Tafil (یُفَعِّلُ)
  if (chars.length === 3) {
    if (hasShaddaOnEye) {
      return { babId: 'tafil', root: stem, wazn: 'یُفَعِّلُ' };
    }
    if (hasDammaPrefix) {
      return { babId: 'ifal', root: stem, wazn: 'یُفعِلُ' };
    }
    return { babId: 'mujarrad', root: stem, wazn: 'یَفعَلُ' };
  }
  return null;
}

interface CandidateVerbParse {
  score: number;
  verb: ArabicVerbAnalysis;
  translationFa: string;
  examNotes: string[];
}

function tryParseAsVerb(
  coreWithHarakat: string,
  coreNorm: string,
  attachedPronoun: ArabicAttachedPronoun | null,
  prefixes: ArabicPrefixMatch[],
  precedingParticle?: string
): CandidateVerbParse | null {
  const hasFuturePrefix = prefixes.some((p) => p.kind === 'future');
  const hasLamCommand = prefixes.some((p) => p.kind === 'lam-command');
  const kept = normalizeLettersKeepHarakat(coreWithHarakat);

  // Check Special Irregular Verbs first (exact normalized form match)
  for (const sp of NORMALIZED_SPECIAL_VERB_ENTRIES) {
    if (sp.exactForms && sp.exactForms[coreNorm]) {
      const hit = sp.exactForms[coreNorm];
      const tense: ArabicVerbAnalysis['tense'] = hasFuturePrefix
        ? 'mustaqbal'
        : precedingParticle === 'لم' || precedingParticle === 'لما'
          ? 'mudari-majzum'
          : precedingParticle === 'لن' || precedingParticle === 'ان' || precedingParticle === 'كي' || precedingParticle === 'لكي' || precedingParticle === 'حتي'
            ? 'mudari-mansub'
            : hit.tense;
      const meta = SIGHAH_META[hit.sighahNo - 1];
      const lexicon = VERB_BY_ROOT.get(normalizeArabicText(sp.root));
      const voice = hit.voice || 'active';
      const babMeta = BAB_META[sp.babId];
      const polarity: 'affirmative' | 'negative' =
        precedingParticle === 'لم' || precedingParticle === 'لن' || precedingParticle === 'لما'
          ? 'negative'
          : 'affirmative';

      const translationFa =
        hit.meaningOverride ||
        formatPersianVerbTranslation({
          tense,
          voice,
          polarity,
          sighahNo: hit.sighahNo,
          babId: sp.babId,
          lexicon,
          special: sp,
          attachedPronoun,
          precedingParticle,
        });

      const tenseLabelFa =
        tense === 'madi'
          ? 'فعل ماضی'
          : tense === 'amr'
            ? 'فعل امر'
            : tense === 'mustaqbal'
              ? 'فعل مضارع مستقبل (سَـ)'
              : tense === 'mudari-majzum'
                ? 'فعل مضارع مجزوم'
                : tense === 'mudari-mansub'
                  ? 'فعل مضارع منصوب'
                  : 'فعل مضارع';

      return {
        score: 120,
        translationFa,
        examNotes: [
          `این فعل از افعال ${sp.weakType} است؛ به تغییر یا حذف حرف عله در صیغه‌ها دقت کنید.`,
        ],
        verb: {
          tense,
          tenseLabelFa,
          voice,
          voiceLabelFa: voice === 'passive' ? 'مجهول' : 'معلوم',
          polarity,
          sighahNo: hit.sighahNo,
          sighahLabel: meta.label,
          personLabel: meta.person,
          genderLabel: meta.gender,
          numberLabel: meta.number,
          pronounFa: meta.pronounFa,
          rootLetters: Array.from(sp.root).join(' - '),
          babId: sp.babId,
          babNameFa: babMeta.nameFa,
          babFormula: babMeta.formula,
          babMeaningNote: babMeta.meaningNote,
          wazn: babMeta.formula.split('/')[0].trim(),
          weakType: sp.weakType,
          conjugationTable: buildVerbConjugationTable(sp.root, sp.babId, lexicon),
        },
      };
    }
  }

  // Vowel / Voice detection from harakat if present
  const hasDammaStart = new RegExp(`^.${DAMMA}`).test(kept);
  const hasPassiveMadiHarakat = new RegExp(`^.${DAMMA}.${KASRA}`).test(kept);
  const hasPassiveMudariHarakat = new RegExp(`^.${DAMMA}.+${FATHA}.`).test(kept);
  const hasShadda = kept.includes(SHADDA);

  const candidates: CandidateVerbParse[] = [];

  // A) Try MUDARI patterns: [ي | ت | أ | ن] + stem + [ان | ون | وا | ين | ن | '']
  const mudariMatch = coreNorm.match(/^(ي|ت|ا|ن)(.+?)(ان|ون|ين|وا|ن|ي)?$/);
  if (mudariMatch) {
    const pre = mudariMatch[1];
    const stem = mudariMatch[2];
    const suf = mudariMatch[3] || '';

    // Determine valid sighah(s) from (pre, suf)
    const mudariSighahs: number[] = [];
    if (pre === 'ي' && suf === '') mudariSighahs.push(1);
    if (pre === 'ي' && suf === 'ان') mudariSighahs.push(2);
    if (pre === 'ي' && (suf === 'ون' || suf === 'وا')) mudariSighahs.push(3);
    if (pre === 'ت' && suf === '') mudariSighahs.push(4); // 4 or 7 (both marked)
    if (pre === 'ت' && suf === 'ان') mudariSighahs.push(5); // 5, 8, 11
    if (pre === 'ي' && suf === 'ن') mudariSighahs.push(6);
    if (pre === 'ت' && (suf === 'ون' || suf === 'وا')) mudariSighahs.push(9);
    if (pre === 'ت' && (suf === 'ين' || suf === 'ي')) mudariSighahs.push(10);
    if (pre === 'ت' && suf === 'ن') mudariSighahs.push(12);
    if (pre === 'ا' && suf === '') mudariSighahs.push(13);
    if (pre === 'ن' && suf === '') mudariSighahs.push(14);

    if (mudariSighahs.length > 0 && stem.length >= 3 && stem.length <= 6) {
      const babGuess = detectBabFromMudariStem(stem, hasDammaStart, hasShadda);
      if (babGuess) {
        const sighahNo = mudariSighahs[0];
        const lexicon = VERB_BY_ROOT.get(babGuess.root);
        const voice: 'active' | 'passive' = hasPassiveMudariHarakat ? 'passive' : 'active';
        const isNahy = precedingParticle === 'لا' && [7, 8, 9, 10, 11, 12].includes(sighahNo) && suf !== 'ون' && suf !== 'ان' && suf !== 'ين';
        const tense: ArabicVerbAnalysis['tense'] = hasFuturePrefix
          ? 'mustaqbal'
          : isNahy
            ? 'nahy'
            : hasLamCommand || precedingParticle === 'لم' || precedingParticle === 'لما'
              ? 'mudari-majzum'
              : precedingParticle === 'لن' || precedingParticle === 'ان' || precedingParticle === 'كي' || precedingParticle === 'لكي' || precedingParticle === 'حتي'
                ? 'mudari-mansub'
                : 'mudari';
        const polarity: 'affirmative' | 'negative' =
          isNahy || precedingParticle === 'لم' || precedingParticle === 'لن' || precedingParticle === 'لما' || precedingParticle === 'لا'
            ? 'negative'
            : 'affirmative';

        // Adjust bab if lexicon confirms Tafil/Ifal when harakat weren't typed
        let finalBab = babGuess.babId;
        if (lexicon && finalBab === 'mujarrad' && hasDammaStart && !hasShadda) {
          finalBab = lexicon.mazidMeanings?.ifal ? 'ifal' : 'tafil';
        }
        const babMeta = BAB_META[finalBab];
        const meta = SIGHAH_META[sighahNo - 1];
        let score = (lexicon ? 85 : 35) + (suf === 'وا' || suf === 'ون' || suf === 'ين' ? 8 : 0);
        // Prevent "تَعَلَّموا" (Fatha on ت) from scoring as Bab Tafil Mudari ("تُعَلِّموا")
        if (finalBab === 'tafil' && pre === 'ت' && !hasDammaStart) {
          score -= kept.startsWith(`ت${FATHA}`) ? 40 : 18;
        }

        const examNotes: string[] = [];
        if (pre === 'ت' && suf === '') {
          examNotes.push('نکته امتحانی: صیغه‌های مفرد مؤنث غایب (صیغه ۴) و مفرد مذکر مخاطب (صیغه ۷) از نظر ظاهر یکسان‌اند (تَفْعَلُ) و با بافت جمله تشخیص داده می‌شوند.');
        }
        if (pre === 'ت' && suf === 'ان') {
          examNotes.push('نکته امتحانی: مثنی‌های مخاطب و مثنی مؤنث غایب (تَفْعَلانِ) هر سه هم‌شکل‌اند.');
        }
        if ((suf === 'وا' || suf === 'ي') && ['لم', 'لما', 'لن', 'ان', 'كي', 'لكي', 'حتي'].includes(precedingParticle || '')) {
          examNotes.push('نکته طلایی: حرف «ن» در انتهای این فعل به دلیل آمدن ادات جزم یا نصب حذف شده است (حذف نون اعراب).');
        }
        if (voice === 'passive') {
          examNotes.push('این فعل به صورت مجهول تلفظ شده (اولش مضموم و ماقبل آخرش مفتوح: یُفعَلُ).');
        }

        candidates.push({
          score,
          translationFa: formatPersianVerbTranslation({
            tense,
            voice,
            polarity,
            sighahNo,
            babId: finalBab,
            lexicon,
            attachedPronoun,
            precedingParticle,
          }),
          examNotes,
          verb: {
            tense,
            tenseLabelFa:
              tense === 'mustaqbal'
                ? 'فعل مضارع مستقبل (آینده)'
                : tense === 'nahy'
                  ? 'فعل نهی'
                  : tense === 'mudari-majzum'
                    ? hasLamCommand
                      ? 'فعل امر غایب/متکلم (لام امر)'
                      : 'فعل مضارع مجزوم'
                    : tense === 'mudari-mansub'
                      ? 'فعل مضارع منصوب (التزامی / آینده منفی)'
                      : 'فعل مضارع',
            voice,
            voiceLabelFa: voice === 'passive' ? 'مجهول' : 'معلوم',
            polarity,
            sighahNo,
            sighahLabel: meta.label,
            personLabel: meta.person,
            genderLabel: meta.gender,
            numberLabel: meta.number,
            pronounFa: meta.pronounFa,
            rootLetters: Array.from(babGuess.root).join(' - '),
            babId: finalBab,
            babNameFa: babMeta.nameFa,
            babFormula: babMeta.formula,
            babMeaningNote: babMeta.meaningNote,
            wazn: babGuess.wazn,
            weakType: lexicon?.weakType || 'صحیح و سالم',
            conjugationTable: buildVerbConjugationTable(babGuess.root, finalBab, lexicon),
          },
        });
      }
    }
  }

  // B) Try MADI patterns: stem + [ا | وا | ت | تا | ن | تما | تم | تن | نا | '']
  const madiEndings: { suf: string; sighah: number }[] = [
    { suf: 'تما', sighah: 8 },
    { suf: 'تم', sighah: 9 },
    { suf: 'تن', sighah: 12 },
    { suf: 'تا', sighah: 5 },
    { suf: 'وا', sighah: 3 },
    { suf: 'نا', sighah: 14 },
    { suf: 'ا', sighah: 2 },
    { suf: 'ت', sighah: 4 }, // also covers 7 (تَ/تِ) & 13 (تُ)
    { suf: 'ن', sighah: 6 },
    { suf: '', sighah: 1 },
  ];

  for (const mEnd of madiEndings) {
    if (mEnd.suf && !coreNorm.endsWith(mEnd.suf)) continue;
    const stem = mEnd.suf ? coreNorm.slice(0, -mEnd.suf.length) : coreNorm;
    if (stem.length < 3 || stem.length > 6) continue;

    // Exclude strings that start with ت unless it's a true Bab Tafaul/Tafaaul
    const babGuess = detectBabFromMadiStem(stem);
    if (!babGuess) continue;

    let sighahNo = mEnd.sighah;
    // Refine تَ / تِ / تُ / تْ using harakat if provided
    if (mEnd.suf === 'ت') {
      if (kept.endsWith(`ت${FATHA}`)) sighahNo = 7;
      else if (kept.endsWith(`ت${KASRA}`)) sighahNo = 10;
      else if (kept.endsWith(`ت${DAMMA}`)) sighahNo = 13;
      else if (kept.endsWith(`ت${SUKUN}`)) sighahNo = 4;
    }

    let finalBab = babGuess.babId;
    if (finalBab === 'mujarrad' && hasShadda) {
      finalBab = 'tafil';
    }
    const lexicon = VERB_BY_ROOT.get(babGuess.root);
    const voice: 'active' | 'passive' = hasPassiveMadiHarakat ? 'passive' : 'active';
    const babMeta = BAB_META[finalBab];
    const meta = SIGHAH_META[sighahNo - 1];

    // Penalize unknown single-root matches if it looks like a common noun
    let score = lexicon ? 82 : 28;
    if (mEnd.suf === 'تم' || mEnd.suf === 'تما' || mEnd.suf === 'وا' || mEnd.suf === 'نا') {
      score += 8;
    }
    if (finalBab === 'tafaul' && hasShadda && kept.startsWith(`ت${FATHA}`)) {
      score += 12;
    }
    // Check harakat to give Madi vs Amr priority (e.g. اِستَغفَروا vs اِستَغفِروا)
    if (finalBab === 'ifal' && new RegExp(`^ا${KASRA}`).test(kept)) {
      score -= 20; // likely Amr Mujarrad instead of Madi Ifal
    }
    if (['ifal', 'tafil', 'mufaala', 'infial', 'iftial', 'istifal'].includes(finalBab)) {
      const hasKasraEyeBeforeEnding = new RegExp(`${KASRA}.(?:وا|ا|ي|ن)?$`).test(kept);
      const hasFathaEyeBeforeEnding = new RegExp(`${FATHA}.(?:وا|ا|ي|ن)?$`).test(kept);
      if (hasKasraEyeBeforeEnding) score -= 22;
      if (hasFathaEyeBeforeEnding) score += 16;
    }

    const examNotes: string[] = [];
    if (mEnd.suf === 'ت' && !kept.match(/ت[\u064E-\u0652]$/)) {
      examNotes.push(
        'نکته اعراب: حرف «ت» در انتهای ماضی می‌تواند «تْ» (صیغه ۴ غائبه)، «تَ» (صیغه ۷ تو مذکر)، «تِ» (صیغه ۱۰ تو مؤنث) یا «تُ» (صیغه ۱۳ من) باشد.'
      );
    }
    if (voice === 'passive') {
      examNotes.push('این فعل ماضی مجهول است (وزن فُعِلَ: اولش ضمه و عین‌الفعلش کسره دارد).');
    }

    candidates.push({
      score,
      translationFa: formatPersianVerbTranslation({
        tense: 'madi',
        voice,
        polarity: precedingParticle === 'ما' ? 'negative' : 'affirmative',
        sighahNo,
        babId: finalBab,
        lexicon,
        attachedPronoun,
        precedingParticle,
      }),
      examNotes,
      verb: {
        tense: 'madi',
        tenseLabelFa: precedingParticle === 'قد' || precedingParticle === 'لقد' ? 'فعل ماضی (با قد = نقلی)' : 'فعل ماضی',
        voice,
        voiceLabelFa: voice === 'passive' ? 'مجهول' : 'معلوم',
        polarity: precedingParticle === 'ما' ? 'negative' : 'affirmative',
        sighahNo,
        sighahLabel: meta.label,
        personLabel: meta.person,
        genderLabel: meta.gender,
        numberLabel: meta.number,
        pronounFa: meta.pronounFa,
        rootLetters: Array.from(babGuess.root).join(' - '),
        babId: finalBab,
        babNameFa: babMeta.nameFa,
        babFormula: babMeta.formula,
        babMeaningNote: babMeta.meaningNote,
        wazn: babGuess.wazn,
        weakType: lexicon?.weakType || 'صحیح و سالم',
        conjugationTable: buildVerbConjugationTable(babGuess.root, finalBab, lexicon),
      },
    });
  }

  // C) Try AMR patterns (Imperative): اِفعَل / أفعِل / فَعِّل / اِستَفعِل + [ا | وا | ي | ن | '']
  const amrEndings: { suf: string; sighah: number }[] = [
    { suf: 'وا', sighah: 9 },
    { suf: 'ا', sighah: 8 },
    { suf: 'ي', sighah: 10 },
    { suf: 'ن', sighah: 12 },
    { suf: '', sighah: 7 },
  ];

  for (const aEnd of amrEndings) {
    if (aEnd.suf && !coreNorm.endsWith(aEnd.suf)) continue;
    const stem = aEnd.suf ? coreNorm.slice(0, -aEnd.suf.length) : coreNorm;
    if (stem.length < 3 || stem.length > 6) continue;

    let amrBab: { babId: ArabicBabId; root: string; wazn: string } | null = null;
    const chars = Array.from(stem);
    if (chars.length === 6 && chars[0] === 'ا' && chars[1] === 'س' && chars[2] === 'ت') {
      amrBab = { babId: 'istifal', root: chars.slice(3).join(''), wazn: 'اِستَفعِلْ' };
    } else if (chars.length === 5 && chars[0] === 'ا' && chars[1] === 'ن') {
      amrBab = { babId: 'infial', root: chars.slice(2).join(''), wazn: 'اِنفَعِلْ' };
    } else if (chars.length === 5 && chars[0] === 'ا' && chars[2] === 'ت') {
      amrBab = { babId: 'iftial', root: `${chars[1]}${chars[3]}${chars[4]}`, wazn: 'اِفتَعِلْ' };
    } else if (chars.length === 4 && chars[0] === 'ا') {
      // Distinguish Amr Mujarrad (اِفعَلْ) vs Amr Ifal (أفعِلْ) via harakat or lexicon
      const hasFathaHamza = kept.startsWith('أ') || new RegExp(`^ا${FATHA}`).test(kept);
      const rootCandidate = chars.slice(1).join('');
      const lex = VERB_BY_ROOT.get(rootCandidate);
      const isIfal = hasFathaHamza || (lex?.mazidMeanings?.ifal && !lex.mudariEyeVowel);
      amrBab = {
        babId: isIfal ? 'ifal' : 'mujarrad',
        root: rootCandidate,
        wazn: isIfal ? 'أَفعِلْ' : 'اِفعَلْ',
      };
    } else if (chars.length === 5 && chars[0] === 'ت' && chars[2] === 'ا') {
      amrBab = { babId: 'tafaaul', root: `${chars[1]}${chars[3]}${chars[4]}`, wazn: 'تَفاعَلْ' };
    } else if (chars.length === 4 && chars[0] === 'ت') {
      amrBab = { babId: 'tafaul', root: chars.slice(1).join(''), wazn: 'تَفَعَّلْ' };
    } else if (chars.length === 3 && hasShadda) {
      amrBab = { babId: 'tafil', root: stem, wazn: 'فَعِّلْ' };
    }

    if (!amrBab) continue;
    const lexicon = VERB_BY_ROOT.get(amrBab.root);
    if (!lexicon && amrBab.babId === 'mujarrad') continue;

    let score = lexicon ? 78 : 25;
    if (kept.endsWith(SUKUN) || new RegExp(`^ا[${KASRA}${DAMMA}]`).test(kept)) {
      score += 18;
    }
    if (['ifal', 'tafil', 'mufaala', 'infial', 'iftial', 'istifal'].includes(amrBab.babId)) {
      const hasKasraEyeBeforeEnding = new RegExp(`${KASRA}.(?:وا|ا|ي|ن)?$`).test(kept);
      const hasFathaEyeBeforeEnding = new RegExp(`${FATHA}.(?:وا|ا|ي|ن)?$`).test(kept);
      if (hasKasraEyeBeforeEnding) score += 26;
      if (hasFathaEyeBeforeEnding) score -= 18;
    }
    if (amrBab.babId === 'mujarrad' && aEnd.suf === '' && !kept.endsWith(SUKUN) && !new RegExp(`^ا[${KASRA}${DAMMA}]`).test(kept)) {
      score += 4;
    }

    const babMeta = BAB_META[amrBab.babId];
    const meta = SIGHAH_META[aEnd.sighah - 1];
    candidates.push({
      score,
      translationFa: formatPersianVerbTranslation({
        tense: 'amr',
        voice: 'active',
        polarity: 'affirmative',
        sighahNo: aEnd.sighah,
        babId: amrBab.babId,
        lexicon,
        attachedPronoun,
        precedingParticle,
      }),
      examNotes: [
        amrBab.babId === 'mujarrad'
          ? 'فعل امر ثلاثی مجرد با حذف حرف مضارعه و افزودن همزه وصل (اِـ / اُـ) ساخته شده و آخرش مجزوم است.'
          : `فعل امر در ${babMeta.nameFa} با مجزوم کردن آخر فعل ساخته شده است.`,
      ],
      verb: {
        tense: 'amr',
        tenseLabelFa: 'فعل امر حاضر',
        voice: 'active',
        voiceLabelFa: 'معلوم',
        polarity: 'affirmative',
        sighahNo: aEnd.sighah,
        sighahLabel: meta.label,
        personLabel: meta.person,
        genderLabel: meta.gender,
        numberLabel: meta.number,
        pronounFa: meta.pronounFa,
        rootLetters: Array.from(amrBab.root).join(' - '),
        babId: amrBab.babId,
        babNameFa: babMeta.nameFa,
        babFormula: babMeta.formula,
        babMeaningNote: babMeta.meaningNote,
        wazn: amrBab.wazn,
        weakType: lexicon?.weakType || 'صحیح و سالم',
        conjugationTable: buildVerbConjugationTable(amrBab.root, amrBab.babId, lexicon),
      },
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((x, y) => y.score - x.score);
  return candidates[0];
}

function tryParseAsNoun(
  coreNorm: string,
  prefixes: ArabicPrefixMatch[],
  attachedPronoun: ArabicAttachedPronoun | null
): {
  score: number;
  translationFa: string;
  noun: ArabicNounAnalysis;
  examNotes: string[];
} | null {
  const hasArticle = prefixes.some((p) => p.kind === 'article');
  const hasPrep = prefixes.some((p) => p.kind === 'preposition');
  const definiteness: ArabicNounAnalysis['definiteness'] = hasArticle
    ? 'معرفه به ال'
    : attachedPronoun
      ? 'معرفه به اضافه/ضمیر'
      : 'نکره / عام';

  const buildCaseHint = (num: ArabicNounAnalysis['numberLabel']) => {
    if (hasPrep) {
      if (num === 'مثنی') return 'مجرور به حرف جر (با یاءِ «ـَینِ»)';
      if (num === 'جمع مذکر سالم') return 'مجرور به حرف جر (با یاءِ «ـینَ»)';
      if (num === 'جمع مؤنث سالم') return 'مجرور به حرف جر (با کسره)';
      return 'مجرور به حرف جر';
    }
    if (num === 'مثنی') {
      return coreNorm.endsWith('ان')
        ? 'مرفوع به «الف» (فاعل / مبتدا / خبر)'
        : 'منصوب یا مجرور به «یاء» (مفعول / اسم إنّ / مجرور)';
    }
    if (num === 'جمع مذکر سالم') {
      return coreNorm.endsWith('ون')
        ? 'مرفوع به «واو» (فاعل / مبتدا / خبر)'
        : 'منصوب یا مجرور به «یاء» (مفعول / اسم إنّ / مجرور)';
    }
    if (num === 'جمع مؤنث سالم') {
      return 'علامت نصب در جمع مؤنث سالم به جای فتحه، کسره است (نکته مهم امتحان!)';
    }
    return 'بسته به نقش در جمله: مرفوع (ضمه) / منصوب (فتحه) / مجرور (کسره)';
  };

  // 1. Direct lexicon lookup
  const direct = NORMALIZED_FIXED_LEXICON.get(coreNorm);
  if (direct && (direct.category === 'noun' || direct.category === 'number')) {
    const numLabel = direct.numberLabel || 'مفرد';
    const genderLabel = direct.gender || (coreNorm.endsWith('ة') ? 'مؤنث' : 'مذکر');
    const examNotes = direct.examTip ? [direct.examTip] : [];
    const trans = attachedPronoun
      ? `${direct.translationFa}ِ ${attachedPronoun.meaningFa}`
      : direct.translationFa;
    return {
      score: 110,
      translationFa: trans,
      examNotes,
      noun: {
        subtype: direct.subtype,
        derivationFa: direct.subtype,
        numberLabel: numLabel,
        genderLabel,
        definiteness,
        caseHint: buildCaseHint(numLabel),
      },
    };
  }

  // 2. Check Dual & Regular Plurals based on singular stem in FIXED_LEXICON or root lexicon
  const pluralChecks: {
    suffix: string;
    numLabel: ArabicNounAnalysis['numberLabel'];
    gender: 'مذکر' | 'مؤنث';
    persianSuffix: string;
  }[] = [
    { suffix: 'ون', numLabel: 'جمع مذکر سالم', gender: 'مذکر', persianSuffix: 'ان / ها' },
    { suffix: 'ين', numLabel: 'جمع مذکر سالم', gender: 'مذکر', persianSuffix: 'ان / ها' },
    { suffix: 'ات', numLabel: 'جمع مؤنث سالم', gender: 'مؤنث', persianSuffix: 'ها' },
    { suffix: 'ان', numLabel: 'مثنی', gender: 'مذکر', persianSuffix: 'دو ...' },
    { suffix: 'تان', numLabel: 'مثنی', gender: 'مؤنث', persianSuffix: 'دو ...' },
    { suffix: 'تين', numLabel: 'مثنی', gender: 'مؤنث', persianSuffix: 'دو ...' },
  ];

  for (const pc of pluralChecks) {
    if (!coreNorm.endsWith(pc.suffix) || coreNorm.length <= pc.suffix.length + 2) continue;
    const base = coreNorm.slice(0, -pc.suffix.length);
    const hitBase = NORMALIZED_FIXED_LEXICON.get(base) || NORMALIZED_FIXED_LEXICON.get(`${base}ة`);
    if (hitBase) {
      const cleanMeaning = hitBase.translationFa.split('/')[0].trim();
      const pluralTail = /[او]$/.test(cleanMeaning) ? `${cleanMeaning}ها / ${cleanMeaning}یان` : `${cleanMeaning}‌ها / ${cleanMeaning}ان`;
      const trans =
        pc.numLabel === 'مثنی'
          ? `دو ${cleanMeaning}`
          : pluralTail;
      return {
        score: 98,
        translationFa: attachedPronoun ? `${trans}ِ ${attachedPronoun.meaningFa}` : trans,
        examNotes: [
          pc.numLabel === 'جمع مذکر سالم'
            ? 'نشانه‌های جمع مذکر سالم: «ـونَ» در حالت رفع و «ـینَ» در حالت نصب و جر (مفتوح‌النون).'
            : pc.numLabel === 'مثنی'
              ? 'نشانه‌های مثنی: «ـانِ» در حالت رفع و «ـَینِ» در حالت نصب و جر (مکسورالنون).'
              : 'نکته امتحانی: جمع مؤنث سالم با «ـات» ساخته می‌شود و هیچ‌گاه فتحه نمی‌گیرد (منصوب به کسره است).',
        ],
        noun: {
          subtype: hitBase.subtype,
          derivationFa: `${hitBase.subtype} (${pc.numLabel})`,
          numberLabel: pc.numLabel,
          genderLabel: pc.gender,
          definiteness,
          caseHint: buildCaseHint(pc.numLabel),
          singularGuess: base,
        },
      };
    }
  }

  // 3. Derived Noun Patterns (مشتقات: فاعل، مفعول، فعّال، أفعَل، مَفعَل، مِفعال، مُفعِل...)
  const chars = Array.from(coreNorm.replace(/ة$/, ''));
  const isFemEnding = coreNorm.endsWith('ة');

  // فاعل (Isim Fa'il Mujarrad): 4 chars, chars[1] === 'ا'
  if (chars.length === 4 && chars[1] === 'ا') {
    const root = `${chars[0]}${chars[2]}${chars[3]}`;
    const lex = VERB_BY_ROOT.get(root);
    if (lex) {
      const trans = `${lex.mudariStem}نده (${lex.nounMeaning})`;
      return {
        score: 86,
        translationFa: attachedPronoun ? `${trans}ِ ${attachedPronoun.meaningFa}` : trans,
        examNotes: ['اسم فاعل ثلاثی مجرد بر وزن «فاعِل» است و بر انجام‌دهنده کار دلالت دارد.'],
        noun: {
          subtype: 'مشتق (اسم فاعل ثلاثی مجرد)',
          derivationFa: 'اسم فاعل بر وزن «فاعِل»',
          numberLabel: 'مفرد',
          genderLabel: isFemEnding ? 'مؤنث' : 'مذکر',
          definiteness,
          caseHint: buildCaseHint('مفرد'),
          rootGuess: Array.from(root).join(' - '),
        },
      };
    }
  }

  // مفعول (Isim Maf'ul Mujarrad): 5 chars, م + F + A + و + L
  if (chars.length === 5 && chars[0] === 'م' && chars[3] === 'و') {
    const root = `${chars[1]}${chars[2]}${chars[4]}`;
    const lex = VERB_BY_ROOT.get(root);
    const trans = lex ? `${lex.passiveMadi.replace(/ شد$/, 'ه')}` : `بر وزن مَفعول`;
    return {
      score: lex ? 88 : 50,
      translationFa: attachedPronoun ? `${trans}ِ ${attachedPronoun.meaningFa}` : trans,
      examNotes: ['اسم مفعول ثلاثی مجرد بر وزن «مَفعول» است و بر انجام‌شدن کار روی آن دلالت دارد.'],
      noun: {
        subtype: 'مشتق (اسم مفعول ثلاثی مجرد)',
        derivationFa: 'اسم مفعول بر وزن «مَفعول»',
        numberLabel: 'مفرد',
        genderLabel: isFemEnding ? 'مؤنث' : 'مذکر',
        definiteness,
        caseHint: buildCaseHint('مفرد'),
        rootGuess: Array.from(root).join(' - '),
      },
    };
  }

  // مفعل (اسم مکان و زمان): 4 chars starting with م
  if (chars.length === 4 && chars[0] === 'م') {
    const root = chars.slice(1).join('');
    const lex = VERB_BY_ROOT.get(root);
    return {
      score: lex ? 76 : 40,
      translationFa: lex ? `محل/زمانِ ${lex.nounMeaning}` : 'اسم مکان یا زمان (وزن مَفعَل)',
      examNotes: ['کلمات بر وزن «مَفعَل / مَفعِل» معمولاً اسم مکان یا زمان هستند (مثل مَدرَسَة، مَسجِد، مَکتَب).'],
      noun: {
        subtype: 'مشتق (اسم مکان / زمان)',
        derivationFa: 'وزن «مَفعَل / مَفعِل»',
        numberLabel: 'مفرد',
        genderLabel: isFemEnding ? 'مؤنث' : 'مذکر',
        definiteness,
        caseHint: buildCaseHint('مفرد'),
        rootGuess: Array.from(root).join(' - '),
      },
    };
  }

  // أفعَل (اسم تفضیل): 4 chars starting with ا
  if (chars.length === 4 && chars[0] === 'ا') {
    const root = chars.slice(1).join('');
    const lex = VERB_BY_ROOT.get(root);
    if (lex) {
      return {
        score: 72,
        translationFa: `${lex.nounMeaning}‌تر / بهترین در ${lex.nounMeaning}`,
        examNotes: ['وزن «أَفعَل» برای مذکر و «فُعلی» برای مؤنث، اسم تفضیل (برتر و برترین) می‌سازد و غیرمنصرف است (تنوین نمی‌گیرد).'],
        noun: {
          subtype: 'مشتق (اسم تفضیل)',
          derivationFa: 'اسم تفضیل بر وزن «أَفعَل»',
          numberLabel: 'مفرد',
          genderLabel: 'مذکر',
          definiteness,
          caseHint: 'اسم تفضیل غیرمنصرف است (تنوین و کسره به جز با ال/اضافه نمی‌گیرد)',
          rootGuess: Array.from(root).join(' - '),
        },
      };
    }
  }

  // مشتقات ثلاثی مزید با «مُـ» (مُفعِل، مُفَعِّل، مُفاعِل، مُتَفَعِّل، مُستَفعِل...)
  if (chars.length >= 4 && chars[0] === 'م') {
    return {
      score: 36,
      translationFa: isFemEnding ? 'اسم / صفت (مؤنث)' : 'اسم فاعل یا اسم مفعول باب مزید',
      examNotes: [
        'نکته طلایی امتحان: در ثلاثی مزید، اسم فاعل با «مُـ» و ماقبل آخر مکسور (ـِ) و اسم مفعول با «مُـ» و ماقبل آخر مفتوح (ـَ) ساخته می‌شود (مثل مُعَلِّم / مُعَلَّم).',
      ],
      noun: {
        subtype: 'مشتق باب مزید (با میم مضموم)',
        derivationFa: 'اسم فاعل یا مفعول مزید',
        numberLabel: 'مفرد',
        genderLabel: isFemEnding ? 'مؤنث' : 'مذکر',
        definiteness,
        caseHint: buildCaseHint('مفرد'),
      },
    };
  }

  if (hasArticle || isFemEnding) {
    return {
      score: 32,
      translationFa: isFemEnding ? 'اسم مفرد مؤنث' : 'اسم معرفه به ال',
      examNotes: [],
      noun: {
        subtype: 'اسم',
        derivationFa: 'اسم',
        numberLabel: 'مفرد',
        genderLabel: isFemEnding ? 'مؤنث' : 'مذکر',
        definiteness,
        caseHint: buildCaseHint('مفرد'),
      },
    };
  }

  return null;
}

// ============================================================================
// 6. MAIN SINGLE-WORD & SENTENCE ANALYZER
// ============================================================================

function splitLeadingPrefixes(wordWithHarakat: string, wordNorm: string): {
  prefixes: ArabicPrefixMatch[];
  restHarakat: string;
  restNorm: string;
}[] {
  const results: { prefixes: ArabicPrefixMatch[]; restHarakat: string; restNorm: string }[] = [
    { prefixes: [], restHarakat: wordWithHarakat, restNorm: wordNorm },
  ];

  const singlePrefixDefs: {
    ch: string;
    match: ArabicPrefixMatch;
  }[] = [
    {
      ch: 'و',
      match: { text: 'وَ', meaningFa: 'و', grammaticalRole: 'حرف عطف / قسم', kind: 'conjunction' },
    },
    {
      ch: 'ف',
      match: { text: 'فَـ', meaningFa: 'پس / سپس', grammaticalRole: 'حرف عطف تفریع', kind: 'conjunction' },
    },
    {
      ch: 'ب',
      match: { text: 'بِـ', meaningFa: 'به / با', grammaticalRole: 'حرف جر', kind: 'preposition' },
    },
    {
      ch: 'ل',
      match: { text: 'لِـ', meaningFa: 'برای / تا / باید', grammaticalRole: 'حرف جر / لام امر یا تعلیل', kind: 'lam-command' },
    },
    {
      ch: 'ك',
      match: { text: 'كَـ', meaningFa: 'مانندِ', grammaticalRole: 'حرف جر تشبیه', kind: 'preposition' },
    },
    {
      ch: 'س',
      match: { text: 'سَـ', meaningFa: 'خواهد (آینده نزدیک)', grammaticalRole: 'حرف استقبال', kind: 'future' },
    },
  ];

  const stripOneCharAndHarakat = (str: string) => {
    const arr = Array.from(str);
    let idx = 1;
    while (idx < arr.length && HARAKAT_REGEX.test(arr[idx])) {
      HARAKAT_REGEX.lastIndex = 0;
      idx++;
    }
    return arr.slice(idx).join('');
  };

  // Single prefix
  for (const def of singlePrefixDefs) {
    if (wordNorm.startsWith(def.ch) && wordNorm.length >= 3) {
      const rNorm = wordNorm.slice(1);
      const rHar = stripOneCharAndHarakat(wordWithHarakat);
      results.push({ prefixes: [def.match], restHarakat: rHar, restNorm: rNorm });

      // Also prefix + ال (e.g., بالمدرسة، للمعلم، والكتاب)
      if (rNorm.startsWith('ال') && rNorm.length >= 5) {
        const afterAlNorm = rNorm.slice(2);
        const afterAlHar = stripOneCharAndHarakat(stripOneCharAndHarakat(rHar));
        results.push({
          prefixes: [
            def.match,
            { text: 'الـ', meaningFa: '', grammaticalRole: 'حرف تعریف (معرفه‌ساز)', kind: 'article' },
          ],
          restHarakat: afterAlHar,
          restNorm: afterAlNorm,
        });
      }
    }
  }

  // Direct الـ article
  if (wordNorm.startsWith('ال') && wordNorm.length >= 4) {
    const afterAlNorm = wordNorm.slice(2);
    const afterAlHar = stripOneCharAndHarakat(stripOneCharAndHarakat(wordWithHarakat));
    results.push({
      prefixes: [{ text: 'الـ', meaningFa: '', grammaticalRole: 'حرف تعریف (معرفه‌ساز)', kind: 'article' }],
      restHarakat: afterAlHar,
      restNorm: afterAlNorm,
    });
  }

  // Special Arabic "لِلـ..." where ال's Alif dropped after لِـ (e.g. للمدرسة -> ل + ال + مدرسة)
  if (wordNorm.startsWith('لل') && wordNorm.length >= 5) {
    const afterNorm = wordNorm.slice(2);
    const afterHar = stripOneCharAndHarakat(stripOneCharAndHarakat(wordWithHarakat));
    results.push({
      prefixes: [
        { text: 'لِـ', meaningFa: 'برای', grammaticalRole: 'حرف جر', kind: 'preposition' },
        { text: 'الـ', meaningFa: '', grammaticalRole: 'حرف تعریف (الف در اتصال به لِـ حذف شده)', kind: 'article' },
      ],
      restHarakat: afterHar,
      restNorm: afterNorm,
    });
  }

  return results;
}

function splitAttachedPronoun(
  restHarakat: string,
  restNorm: string
): { coreHarakat: string; coreNorm: string; pronoun: ArabicAttachedPronoun | null }[] {
  const out: { coreHarakat: string; coreNorm: string; pronoun: ArabicAttachedPronoun | null }[] = [
    { coreHarakat: restHarakat, coreNorm: restNorm, pronoun: null },
  ];

  const strippedHar = stripArabicHarakat(restHarakat);
  for (const pr of ATTACHED_PRONOUNS) {
    if (restNorm.endsWith(pr.suffix) && restNorm.length > pr.suffix.length + 1) {
      const cutLen = pr.suffix.length;
      const coreNorm = restNorm.slice(0, -cutLen);
      const coreHarakat =
        strippedHar === restNorm ? restHarakat.slice(0, restHarakat.length - cutLen) : coreNorm;
      out.push({ coreHarakat, coreNorm, pronoun: pr });
    }
  }
  return out;
}

export function analyzeArabicWord(rawToken: string, precedingWordNorm?: string): ArabicWordAnalysis {
  const cleanOriginal = cleanTokenEdgePunctuation(rawToken);
  if (!cleanOriginal) {
    return {
      original: rawToken,
      normalized: '',
      category: 'punctuation',
      categoryLabelFa: 'علائم نگارشی',
      prefixes: [],
      coreWord: rawToken,
      attachedPronoun: null,
      translationFa: rawToken,
      alternateMeanings: [],
      grammaticalRoleHint: 'علامت سجاوندی',
      examNotes: [],
    };
  }

  const normalized = normalizeArabicText(cleanOriginal);

  // Check if entire normalized word is a known standalone particle/pronoun/special verb (before splitting prefixes!)
  const directFixed = NORMALIZED_FIXED_LEXICON.get(normalized);
  if (directFixed) {
    const roleHint = directFixed.subtype;
    return {
      original: cleanOriginal,
      normalized,
      category: directFixed.category,
      categoryLabelFa:
        directFixed.category === 'pronoun'
          ? 'ضمیر / اشاره / موصول'
          : directFixed.category === 'particle'
            ? 'حرف / ادات'
            : directFixed.category === 'number'
              ? 'عدد'
              : 'اسم',
      prefixes: [],
      coreWord: normalized,
      attachedPronoun: null,
      translationFa: directFixed.translationFa,
      alternateMeanings: [],
      grammaticalRoleHint: roleHint,
      examNotes: directFixed.examTip ? [directFixed.examTip] : [],
      noun:
        directFixed.category === 'noun' || directFixed.category === 'number'
          ? {
              subtype: directFixed.subtype,
              derivationFa: directFixed.subtype,
              numberLabel: directFixed.numberLabel || 'مفرد',
              genderLabel: directFixed.gender || 'مذکر',
              definiteness: 'معرفه به ال',
              caseHint: 'بسته به نقش در جمله',
            }
          : undefined,
    };
  }

  // Evaluate candidate decompositions: prefix split x pronoun split
  interface ScoredCandidate {
    score: number;
    analysis: ArabicWordAnalysis;
  }
  const scored: ScoredCandidate[] = [];
  const prefixVariants = splitLeadingPrefixes(cleanOriginal, normalized);

  for (const pv of prefixVariants) {
    // Check if restNorm (without prefixes) is a fixed particle/pronoun (e.g. وَمِن = وَ + مِن، فيه = في + هـ)
    const fixedRest = NORMALIZED_FIXED_LEXICON.get(pv.restNorm);
    if (fixedRest && pv.prefixes.length > 0) {
      const prefixMeanings = pv.prefixes.map((p) => p.meaningFa).filter(Boolean).join(' ');
      scored.push({
        score: 112 - pv.prefixes.length,
        analysis: {
          original: cleanOriginal,
          normalized,
          category: fixedRest.category,
          categoryLabelFa:
            fixedRest.category === 'pronoun'
              ? 'ضمیر / اشاره / موصول'
              : fixedRest.category === 'particle'
                ? 'حرف / ادات'
                : fixedRest.category === 'number'
                  ? 'عدد'
                  : 'اسم',
          prefixes: pv.prefixes,
          coreWord: pv.restNorm,
          attachedPronoun: null,
          translationFa: [prefixMeanings, fixedRest.translationFa].filter(Boolean).join(' '),
          alternateMeanings: [],
          grammaticalRoleHint: fixedRest.subtype,
          examNotes: fixedRest.examTip ? [fixedRest.examTip] : [],
        },
      });
    }

    const pronounVariants = splitAttachedPronoun(pv.restHarakat, pv.restNorm);
    for (const prv of pronounVariants) {
      // Case 1: Preposition + Attached Pronoun (e.g. فيه، عليها، لكم، منّي، بِهِ)
      const fixedBeforePronoun = NORMALIZED_FIXED_LEXICON.get(prv.coreNorm);
      if (fixedBeforePronoun && prv.pronoun) {
        const prefixText = pv.prefixes.map((p) => p.meaningFa).filter(Boolean).join(' ');
        if (fixedBeforePronoun.category === 'particle') {
          const basePrep = fixedBeforePronoun.translationFa.split('/')[0].trim();
          scored.push({
            score: 118,
            analysis: {
              original: cleanOriginal,
              normalized,
              category: 'particle',
              categoryLabelFa: 'حرف جر + ضمیر متصل',
              prefixes: pv.prefixes,
              coreWord: prv.coreNorm,
              attachedPronoun: prv.pronoun,
              translationFa: [prefixText, `${basePrep} ${prv.pronoun.meaningFa}`]
                .filter(Boolean)
                .join(' '),
              alternateMeanings: [],
              grammaticalRoleHint: `${fixedBeforePronoun.subtype} + ${prv.pronoun.roleWithPrep}`,
              examNotes: [
                `ترکیب حرف جر «${prv.coreNorm}» با ${prv.pronoun.label} که در محل جر قرار دارد.`,
              ],
            },
          });
          continue;
        }
      }

      // Case 2: Try parsing as Verb (skip if الـ article is present — verbs NEVER take ال!)
      const hasArticle = pv.prefixes.some((p) => p.kind === 'article');
      if (!hasArticle) {
        const verbHit = tryParseAsVerb(
          prv.coreHarakat,
          prv.coreNorm,
          prv.pronoun,
          pv.prefixes,
          precedingWordNorm
        );
        if (verbHit) {
          const prefixText = pv.prefixes
            .filter((p) => p.kind !== 'future' && p.kind !== 'lam-command')
            .map((p) => p.meaningFa)
            .filter(Boolean)
            .join(' ');
          const finalTrans = [prefixText, verbHit.translationFa].filter(Boolean).join(' ');
          // Small penalty for assuming attached pronoun unless no unsplit match is better
          const splitPenalty = (pv.prefixes.length > 0 ? 4 : 0) + (prv.pronoun ? 5 : 0);
          scored.push({
            score: verbHit.score - splitPenalty,
            analysis: {
              original: cleanOriginal,
              normalized,
              category: 'verb',
              categoryLabelFa: `${verbHit.verb.tenseLabelFa} (${verbHit.verb.voiceLabelFa})`,
              prefixes: pv.prefixes,
              coreWord: prv.coreNorm,
              attachedPronoun: prv.pronoun,
              translationFa: finalTrans,
              alternateMeanings: [],
              grammaticalRoleHint: `${verbHit.verb.sighahLabel} — فاعل: ${verbHit.verb.pronounFa}${
                prv.pronoun ? ` | ${prv.pronoun.roleWithVerb}` : ''
              }`,
              examNotes: verbHit.examNotes,
              verb: verbHit.verb,
            },
          });
        }
      }

      // Case 3: Try parsing as Noun / Derived Noun (skip if future prefix سـ or لام امر)
      if (!pv.prefixes.some((p) => p.kind === 'future')) {
        const nounHit = tryParseAsNoun(prv.coreNorm, pv.prefixes, prv.pronoun);
        if (nounHit) {
          const prefixText = pv.prefixes.map((p) => p.meaningFa).filter(Boolean).join(' ');
          const finalTrans = [prefixText, nounHit.translationFa].filter(Boolean).join(' ');
          const splitPenalty = (pv.prefixes.length > 0 ? 2 : 0) + (prv.pronoun ? 4 : 0);
          scored.push({
            score: nounHit.score - splitPenalty,
            analysis: {
              original: cleanOriginal,
              normalized,
              category: 'noun',
              categoryLabelFa: nounHit.noun.subtype,
              prefixes: pv.prefixes,
              coreWord: prv.coreNorm,
              attachedPronoun: prv.pronoun,
              translationFa: finalTrans,
              alternateMeanings: [],
              grammaticalRoleHint: `${nounHit.noun.numberLabel}، ${nounHit.noun.genderLabel} — ${nounHit.noun.caseHint}${
                prv.pronoun ? ` | ${prv.pronoun.roleWithNoun}` : ''
              }`,
              examNotes: nounHit.examNotes,
              noun: nounHit.noun,
            },
          });
        }
      }
    }
  }

  if (scored.length > 0) {
    scored.sort((a, b) => b.score - a.score);
    const best = scored[0].analysis;
    // Collect distinct alternate meanings if a word is ambiguous in exams (like ما / من / تَفعَلُ)
    const alts = scored
      .slice(1, 3)
      .map((c) => `${c.analysis.categoryLabelFa}: ${c.analysis.translationFa}`)
      .filter((txt, idx, arr) => txt !== `${best.categoryLabelFa}: ${best.translationFa}` && arr.indexOf(txt) === idx);
    best.alternateMeanings = alts;
    return best;
  }

  // Fallback unknown word
  return {
    original: cleanOriginal,
    normalized,
    category: 'unknown',
    categoryLabelFa: 'کلمه / واژه',
    prefixes: [],
    coreWord: normalized,
    attachedPronoun: null,
    translationFa: cleanOriginal,
    alternateMeanings: [],
    grammaticalRoleHint: 'در فرهنگ پایه یافت نشد (برای ترجمه جمله از بخش ترجمه جمله هم می‌توان کمک گرفت)',
    examNotes: [
      'اگر این واژه جمع مکسر یا اسم خاص است، شکل مفرد یا بدون اعراب آن را نیز امتحان کنید.',
    ],
  };
}

// ============================================================================
// 7. SENTENCE EXAM RULES & TROUBLESHOOTING (رفع اشکال امتحانی)
// ============================================================================

export function analyzeArabicExamText(inputText: string): ArabicExamAnalysisResult {
  const clean = String(inputText || '').trim();
  if (!clean) {
    return {
      inputText: '',
      mode: 'word',
      examTranslationFa: '',
      literalFlowFa: '',
      words: [],
      sentenceRules: [],
    };
  }

  const rawTokens = clean.split(/\s+/).filter(Boolean);
  const words: ArabicWordAnalysis[] = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const prevNorm = i > 0 ? normalizeArabicText(cleanTokenEdgePunctuation(rawTokens[i - 1])) : undefined;
    const analyzed = analyzeArabicWord(rawTokens[i], prevNorm);
    words.push(analyzed);
  }

  const sentenceRules: ArabicSentenceRuleHint[] = [];

  // Detect key exam grammar combinations across consecutive tokens
  for (let i = 0; i < words.length; i++) {
    const cur = words[i];
    const next = words[i + 1];

    if (cur.normalized === 'لم' && next?.verb) {
      sentenceRules.push({
        title: 'قاعده «لَمْ + فعل مضارع» = ماضی منفی',
        explanation:
          'حرف جزم «لَمْ» بر سر فعل مضارع آمده، آخر آن را مجزوم (ساکن یا بدون نون) کرده و زمان ترجمه را به ماضی منفی تبدیل کرده است.',
        matchedText: `${cur.original} ${next.original} ← ${next.translationFa}`,
      });
    } else if (cur.normalized === 'لن' && next?.verb) {
      sentenceRules.push({
        title: 'قاعده «لَنْ + فعل مضارع» = آینده منفی مؤکد',
        explanation:
          'حرف ناصبه «لَنْ» مضارع را منصوب کرده و ترجمه آن «هرگز نخواهد ...» می‌شود.',
        matchedText: `${cur.original} ${next.original} ← ${next.translationFa}`,
      });
    } else if ((cur.normalized === 'قد' || cur.normalized === 'لقد') && next?.verb?.tense === 'madi') {
      sentenceRules.push({
        title: 'قاعده «قَدْ + فعل ماضی» = ماضی نقلی',
        explanation: 'حرف تحقیق «قَدْ / لَقَدْ» پیش از ماضی معمولاً به صورت ماضی نقلی («... کرده است / قطعاً ...») ترجمه می‌شود.',
        matchedText: `${cur.original} ${next.original} ← ${next.translationFa}`,
      });
    } else if (cur.normalized === 'لا' && next?.verb) {
      sentenceRules.push({
        title:
          next.verb.tense === 'nahy'
            ? 'تشخیص «لا ناهیه» (دستوری منفی: نکن!)'
            : 'تشخیص «لا نافیه» (خبری منفی: نمی‌کند)',
        explanation:
          next.verb.tense === 'nahy'
            ? 'چون مخاطب است و بدون نونِ اعراب یا مجزوم آمده، «لا» ناهیه است و نهی می‌سازد.'
            : 'در اینجا «لا» بر سر مضارع آمده و معنای منفی خبری (نمی‌...) می‌سازد.',
        matchedText: `${cur.original} ${next.original} ← ${next.translationFa}`,
      });
    } else if (cur.normalized === 'ان' && next && (next.category === 'noun' || next.category === 'pronoun')) {
      sentenceRules.push({
        title: 'حروف مشبهة بالفعل («إِنَّ» + اسم منصوب + خبر مرفوع)',
        explanation: '«إِنَّ» به معنای «همانا / قطعاً» اسم بعد از خود را منصوب و خبرش را مرفوع می‌سازد.',
        matchedText: `${cur.original} ${next.original}`,
      });
    } else if (cur.normalized === 'سوف' && next?.verb) {
      sentenceRules.push({
        title: 'حرف استقبال «سَوفَ + مضارع» = آینده',
        explanation: '«سَوفَ» پیش از فعل مضارع زمان آن را به آینده (خواهد ...) می‌برد.',
        matchedText: `${cur.original} ${next.original}`,
      });
    }
  }

  // Construct clean exam Persian translation (combining particles that merge into the following verb)
  const mergedParts: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const next = words[i + 1];
    if (
      next?.verb &&
      ['لم', 'لما', 'لن', 'قد', 'لقد', 'سوف', 'لا', 'ما'].includes(w.normalized)
    ) {
      // Skip separate translation of particle since it's already folded into next.verb translation
      continue;
    }
    const cleanMeaning = w.translationFa.split('/')[0].trim();
    mergedParts.push(cleanMeaning);
  }

  return {
    inputText: clean,
    mode: words.length <= 1 ? 'word' : 'sentence',
    examTranslationFa: mergedParts.join(' '),
    literalFlowFa: words.map((w) => `${w.original} (${w.translationFa.split('/')[0].trim()})`).join(' + '),
    words,
    sentenceRules,
  };
}

// Quick troubleshooting cheatsheet data for the Arabic Exam panel
export const ARABIC_EXAM_QUICK_EXAMPLES = [
  'يَكتُبونَ',
  'اِستَغفِروا',
  'لَم يَذهَبْ',
  'ضُرِبَ',
  'تَعَلَّموا',
  'مَدرَسَة',
  'لَن نَنسى',
  'إِنَّ المُجتَهِدینَ فائِزونَ',
];

export const ARABIC_EXAM_CHEATSHEET: {
  title: string;
  rule: string;
  example: string;
}[] = [
  {
    title: 'تفاوت «لَمْ» و «لَنْ» و «لا» با فعل مضارع',
    rule: 'لَمْ + مضارع مجزوم ← ماضی منفی (نرفت) | لَنْ + مضارع منصوب ← آینده منفی (هرگز نخواهد رفت) | لا + مضارع مخاطب مجزوم ← نهی (نرو!) | لا + مضارع مرفوع ← نمی‌رود.',
    example: 'لَم يَکتُبْ (ننوشت) · لَن يَکتُبَ (هرگز نخواهد نوشت) · لا تَکتُبْ (ننویس)',
  },
  {
    title: 'فرمول سریع تشخیص صیغه‌های ماضی و مضارع',
    rule: 'ماضی: شناسه در آخر فعل است (ـا، ـوا، ـتْ، ـتا، ـنَ، ـتَ، ـتُما، ـتُمْ، ـتِ، ـتُنَّ، ـتُ، ـنا). مضارع: «يَـ / تَـ / أَ / نَـ» در اول و در صورت مثنی/جمع «ـانِ / ـونَ / ـينَ / ـنَ» در آخر.',
    example: 'كَتَبوا (غایب جمع) · تَکتُبينَ (مخاطبه مفرد) · نَکتُبُ (متکلم مع‌الغیر)',
  },
  {
    title: 'نکته طلایی ۸ باب ثلاثی مزید',
    rule: 'إفعال (أَـ / یُـ)، تفعیل (تشدید عین)، مفاعلة (الف پس از فاء)، تفعّل (تَـ + تشدید)، تفاعل (تَـ + الف)، انفعال (اِنـ)، افتعال (اِ + ت وسط)، استفعال (اِستـ).',
    example: 'أَکرَمَ (اکرام) · عَلَّمَ (تعلیم) · جاهَدَ (مجاهده) · اِستَخرَجَ (استخراج)',
  },
  {
    title: 'تشخیص فعل معلوم از مجهول',
    rule: 'ماضی مجهول بر وزن «فُعِلَ» (اول ضمه، ماقبل آخر کسره: کُتِبَ = نوشته شد). مضارع مجهول با اول مضموم و ماقبل آخر مفتوح «یُفعَلُ» (یُکتَبُ = نوشته می‌شود).',
    example: 'خَلَقَ (آفرید) ↔ خُلِقَ (آفریده شد) | یَعلَمُ (می‌داند) ↔ یُعلَمُ (دانسته می‌شود)',
  },
  {
    title: 'رفع اشکال نایب فاعل، اسم فاعل، اسم مفعول و جمع‌ها',
    rule: 'جمع مؤنث سالم (ـات) در حالت نصب به جای فتحه، کسره می‌گیرد. مثنی و جمع مذکر سالم هنگام مضاف‌شدن، «ن» آخرشان حذف می‌شود (مُعَلِّمُو المَدرَسَةِ).',
    example: 'شاهدتُ الطالباتِ · رَأَیتُ المُعَلِّمینَ · کاتِب (کننده) ↔ مَکتوب (شده)',
  },
];
