import type { Language } from './jansathiData';

export type IndianLanguageCode =
  | 'en'
  | 'hi'
  | 'mr'
  | 'bn'
  | 'ta'
  | 'te'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'pa'
  | 'or'
  | 'as'
  | 'ur'
  | 'mai'
  | 'sa'
  | 'kok'
  | 'ne'
  | 'mni'
  | 'doi'
  | 'brx'
  | 'sat'
  | 'ks'
  | 'sd';

export interface IndianLanguageOption {
  code: IndianLanguageCode;
  nativeName: string;
  englishName: string;
  regionHint: string;
  speechLocale: string;
  contentLang: Language;
  switchedHeadline: string;
  switchedSubtext: string;
  heroTitleOverride?: string;
}

export const LOGO_EMBLEM_URL = '/assets/aistudio/image_b9e02c16.png';

export const INDIAN_LANGUAGES_CHART: IndianLanguageOption[] = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    regionHint: 'All India',
    speechLocale: 'en-IN',
    contentLang: 'en',
    switchedHeadline: 'Language changed to English',
    switchedSubtext: 'All guides, documents, and Kisan Mitra are now in English.',
  },
  {
    code: 'hi',
    nativeName: 'हिंदी',
    englishName: 'Hindi',
    regionHint: 'North & Central India',
    speechLocale: 'hi-IN',
    contentLang: 'hi',
    switchedHeadline: 'भाषा हिंदी में बदल गई है',
    switchedSubtext: 'सभी योजनाएं, दस्तावेज़ और किसान मित्र अब हिंदी में हैं।',
  },
  {
    code: 'mr',
    nativeName: 'मराठी',
    englishName: 'Marathi',
    regionHint: 'Maharashtra · Goa',
    speechLocale: 'mr-IN',
    contentLang: 'mr',
    switchedHeadline: 'भाषा मराठीत बदलली आहे',
    switchedSubtext: 'सर्व योजना, कागदपत्रे आणि शेतकरी मित्र आता मराठीत उपलब्ध आहेत.',
  },
  {
    code: 'bn',
    nativeName: 'বাংলা',
    englishName: 'Bengali',
    regionHint: 'West Bengal · Tripura',
    speechLocale: 'bn-IN',
    contentLang: 'en',
    switchedHeadline: 'ভাষা বাংলায় পরিবর্তিত হয়েছে',
    switchedSubtext: 'Jansathi AI is set to Bengali (বাংলা) with clear English scheme details.',
    heroTitleOverride: 'সরকারি প্রকল্প ও নথিপত্রের জন্য সহজ সহায়তা।',
  },
  {
    code: 'ta',
    nativeName: 'தமிழ்',
    englishName: 'Tamil',
    regionHint: 'Tamil Nadu · Puducherry',
    speechLocale: 'ta-IN',
    contentLang: 'en',
    switchedHeadline: 'மொழி தமிழுக்கு மாற்றப்பட்டது',
    switchedSubtext: 'Jansathi AI is set to Tamil (தமிழ்) with clear English scheme details.',
    heroTitleOverride: 'அரசு திட்டங்கள் மற்றும் ஆவணங்களுக்கான எளிய உதவி.',
  },
  {
    code: 'te',
    nativeName: 'తెలుగు',
    englishName: 'Telugu',
    regionHint: 'Andhra Pradesh · Telangana',
    speechLocale: 'te-IN',
    contentLang: 'en',
    switchedHeadline: 'భాష తెలుగులోకి మార్చబడింది',
    switchedSubtext: 'Jansathi AI is set to Telugu (తెలుగు) with clear English scheme details.',
    heroTitleOverride: 'ప్రభుత్వ పథకాలు మరియు పత్రాల కోసం సులభమైన సహాయం.',
  },
  {
    code: 'gu',
    nativeName: 'ગુજરાતી',
    englishName: 'Gujarati',
    regionHint: 'Gujarat · Dadra & Nagar Haveli',
    speechLocale: 'gu-IN',
    contentLang: 'en',
    switchedHeadline: 'ભાષા ગુજરાતીમાં બદલાઈ ગઈ છે',
    switchedSubtext: 'Jansathi AI is set to Gujarati (ગુજરાતી) with clear English scheme details.',
    heroTitleOverride: 'સરકારી યોજનાઓ અને દસ્તાવેજો માટે સરળ મદદ.',
  },
  {
    code: 'kn',
    nativeName: 'ಕನ್ನಡ',
    englishName: 'Kannada',
    regionHint: 'Karnataka',
    speechLocale: 'kn-IN',
    contentLang: 'en',
    switchedHeadline: 'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ',
    switchedSubtext: 'Jansathi AI is set to Kannada (ಕನ್ನಡ) with clear English scheme details.',
    heroTitleOverride: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ದಾಖಲೆಗಳಿಗೆ ಸುಲಭ ಸಹಾಯ.',
  },
  {
    code: 'ml',
    nativeName: 'മലയാളം',
    englishName: 'Malayalam',
    regionHint: 'Kerala · Lakshadweep',
    speechLocale: 'ml-IN',
    contentLang: 'en',
    switchedHeadline: 'ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി',
    switchedSubtext: 'Jansathi AI is set to Malayalam (മലയാളം) with clear English scheme details.',
    heroTitleOverride: 'സർക്കാർ പദ്ധതികൾക്കും രേഖകൾക്കും ലളിതമായ സഹായം.',
  },
  {
    code: 'pa',
    nativeName: 'ਪੰਜਾਬੀ',
    englishName: 'Punjabi',
    regionHint: 'Punjab · Chandigarh',
    speechLocale: 'pa-IN',
    contentLang: 'en',
    switchedHeadline: 'ਭਾਸ਼ਾ ਪੰਜਾਬੀ ਵਿੱਚ ਬਦਲ ਦਿੱਤੀ ਗਈ ਹੈ',
    switchedSubtext: 'Jansathi AI is set to Punjabi (ਪੰਜਾਬੀ) with clear English scheme details.',
    heroTitleOverride: 'ਸਰਕਾਰੀ ਸਕੀਮਾਂ ਅਤੇ ਦਸਤਾਵੇਜ਼ਾਂ ਲਈ ਆਸਾਨ ਮਦਦ।',
  },
  {
    code: 'or',
    nativeName: 'ଓଡ଼ିଆ',
    englishName: 'Odia',
    regionHint: 'Odisha',
    speechLocale: 'or-IN',
    contentLang: 'en',
    switchedHeadline: 'ଭାଷା ଓଡ଼ିଆକୁ ପରିବର୍ତ୍ତନ ହୋଇଛି',
    switchedSubtext: 'Jansathi AI is set to Odia (ଓଡ଼ିଆ) with clear English scheme details.',
    heroTitleOverride: 'ସରକାରୀ ଯୋଜନା ଏବଂ କାଗଜପତ୍ର ପାଇଁ ସହଜ ସହାୟତା।',
  },
  {
    code: 'as',
    nativeName: 'অসমীয়া',
    englishName: 'Assamese',
    regionHint: 'Assam',
    speechLocale: 'as-IN',
    contentLang: 'en',
    switchedHeadline: 'ভাষা অসমীয়ালৈ সলনি কৰা হৈছে',
    switchedSubtext: 'Jansathi AI is set to Assamese (অসমীয়া) with clear English scheme details.',
    heroTitleOverride: 'চৰকাৰী আঁচনি আৰু নথিপত্ৰৰ বাবে সহজ সহায়।',
  },
  {
    code: 'ur',
    nativeName: 'اردو',
    englishName: 'Urdu',
    regionHint: 'Jammu & Kashmir · UP · Telangana',
    speechLocale: 'ur-IN',
    contentLang: 'en',
    switchedHeadline: 'زبان اردو میں تبدیل کر دی گئی ہے',
    switchedSubtext: 'Jansathi AI is set to Urdu (اردو) with clear English scheme details.',
    heroTitleOverride: 'سرکاری اسکیموں اور دستاویزات کے لیے آسان مدد۔',
  },
  {
    code: 'mai',
    nativeName: 'मैथिली',
    englishName: 'Maithili',
    regionHint: 'Bihar · Jharkhand',
    speechLocale: 'hi-IN',
    contentLang: 'hi',
    switchedHeadline: 'भाषा मैथिली मे बदलि गेल अछि',
    switchedSubtext: 'Jansathi AI is set to Maithili with Devanagari scheme guides.',
  },
  {
    code: 'kok',
    nativeName: 'कोंकणी',
    englishName: 'Konkani',
    regionHint: 'Goa · Coastal Karnataka',
    speechLocale: 'mr-IN',
    contentLang: 'mr',
    switchedHeadline: 'भास कोंकणींत बदलली आसा',
    switchedSubtext: 'Jansathi AI is set to Konkani with Devanagari scheme guides.',
  },
  {
    code: 'ne',
    nativeName: 'नेपाली',
    englishName: 'Nepali',
    regionHint: 'Sikkim · Darjeeling',
    speechLocale: 'ne-NP',
    contentLang: 'hi',
    switchedHeadline: 'भाषा नेपालीमा परिवर्तन गरियो',
    switchedSubtext: 'Jansathi AI is set to Nepali with Devanagari scheme guides.',
  },
  {
    code: 'sa',
    nativeName: 'संस्कृतम्',
    englishName: 'Sanskrit',
    regionHint: 'Classical · All India',
    speechLocale: 'hi-IN',
    contentLang: 'hi',
    switchedHeadline: 'भाषा संस्कृते परिवर्तिता अस्ति',
    switchedSubtext: 'Jansathi AI is set to Sanskrit with Devanagari scheme guides.',
  },
  {
    code: 'mni',
    nativeName: 'মৈতৈলোন্',
    englishName: 'Manipuri (Meitei)',
    regionHint: 'Manipur',
    speechLocale: 'en-IN',
    contentLang: 'en',
    switchedHeadline: 'Language set to Manipuri (Meitei)',
    switchedSubtext: 'Jansathi AI is ready with clear citizen & document guides.',
  },
  {
    code: 'doi',
    nativeName: 'डोगरी',
    englishName: 'Dogri',
    regionHint: 'Jammu · Himachal',
    speechLocale: 'hi-IN',
    contentLang: 'hi',
    switchedHeadline: 'भाशा डोगरी च बदली गेई ऐ',
    switchedSubtext: 'Jansathi AI is set to Dogri with Devanagari scheme guides.',
  },
  {
    code: 'brx',
    nativeName: 'बड़ो',
    englishName: 'Bodo',
    regionHint: 'Bodoland · Assam',
    speechLocale: 'hi-IN',
    contentLang: 'hi',
    switchedHeadline: 'रावखौ बड़ोआव सोलायनाय जाबाय',
    switchedSubtext: 'Jansathi AI is set to Bodo with Devanagari scheme guides.',
  },
  {
    code: 'sat',
    nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ',
    englishName: 'Santali',
    regionHint: 'Jharkhand · Odisha · WB',
    speechLocale: 'en-IN',
    contentLang: 'en',
    switchedHeadline: 'Language set to Santali (ᱥᱟᱱᱛᱟᱲᱤ)',
    switchedSubtext: 'Jansathi AI is ready with clear citizen & document guides.',
  },
  {
    code: 'ks',
    nativeName: 'कॉशुर / کشمیری',
    englishName: 'Kashmiri',
    regionHint: 'Kashmir Valley',
    speechLocale: 'en-IN',
    contentLang: 'en',
    switchedHeadline: 'Language set to Kashmiri',
    switchedSubtext: 'Jansathi AI is ready with clear citizen & document guides.',
  },
  {
    code: 'sd',
    nativeName: 'सिन्धी / سنڌي',
    englishName: 'Sindhi',
    regionHint: 'Gujarat · Maharashtra · Rajasthan',
    speechLocale: 'hi-IN',
    contentLang: 'hi',
    switchedHeadline: 'Language set to Sindhi',
    switchedSubtext: 'Jansathi AI is ready with Devanagari scheme & document guides.',
  },
];

export function getIndianLanguageMeta(
  code: IndianLanguageCode
): IndianLanguageOption {
  return (
    INDIAN_LANGUAGES_CHART.find((item) => item.code === code) ??
    INDIAN_LANGUAGES_CHART[0]
  );
}
