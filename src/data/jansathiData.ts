export type Language = 'en' | 'hi' | 'mr';

export type DocStatus = 'ready' | 'pending';

export type DocumentId = 'aadhaar' | 'satbara' | 'income' | 'ration';

export type SchemeCategory =
  | 'all'
  | 'farming'
  | 'housing'
  | 'healthcare'
  | 'women-seniors';

export interface DocumentGuideItem {
  id: DocumentId;
  iconName: 'credit-card' | 'map' | 'file-text' | 'users';
  referenceHint: Record<Language, string>;
  lastChecked: Record<Language, string>;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  whereToGet: Record<Language, string>;
  estimatedTime: Record<Language, string>;
  steps: Record<Language, [string, string, string]>;
  defaultStatus: DocStatus;
}

export interface WelfareScheme {
  id: string;
  category: Exclude<SchemeCategory, 'all'>;
  categoryLabel: Record<Language, string>;
  authorityLabel: Record<Language, string>;
  cycleWindow: Record<Language, string>;
  title: Record<Language, string>;
  benefitAmount: Record<Language, string>;
  benefitFrequency: Record<Language, string>;
  summary: Record<Language, string>;
  eligibility: Record<Language, string[]>;
  requiredDocs: DocumentId[];
  extraNotes: Record<Language, string>;
}

export interface FieldNoteItem {
  id: string;
  tag: Record<Language, string>;
  title: Record<Language, string>;
  detail: Record<Language, string>;
  meta: Record<Language, string>;
}

export interface QuickPrompt {
  id: string;
  label: Record<Language, string>;
  query: Record<Language, string>;
  replyBullets: Record<Language, string[]>;
}

export const VILLAGE_PHOTO_URL = '/assets/aistudio/image_830ae99a.png';
export const FARMER_AVATAR_URL =
  '/src/assets/images/farmer_mascot_avatar_1796913368271.jpg';

export const UI_COPY: Record<
  Language,
  {
    brandName: string;
    navDocuments: string;
    navFieldNotes: string;
    navSchemes: string;
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    heroPhotoCaption: string;
    heroPhotoSubcaption: string;
    ctaFindSchemes: string;
    ctaMyDocuments: string;
    ctaListenPage: string;
    ctaStopListening: string;
    heroSummaryDocsReady: string;
    heroSummaryActiveSchemes: string;
    heroCycleLabel: string;
    vaultTitle: string;
    vaultSubtitle: string;
    vaultReadinessLabel: string;
    vaultPouchTipTitle: string;
    vaultPouchTipBody: string;
    statusReady: string;
    statusPending: string;
    toggleToReady: string;
    toggleToPending: string;
    viewThreeStepGuide: string;
    hideThreeStepGuide: string;
    whereToApplyLabel: string;
    estimatedTimeLabel: string;
    fieldBannerKicker: string;
    fieldBannerTitle: string;
    fieldBannerSubtitle: string;
    schemesTitle: string;
    schemesSubtitle: string;
    searchPlaceholder: string;
    clearSearch: string;
    noSchemesMatch: string;
    resetFilters: string;
    benefitLabel: string;
    eligibilityHeading: string;
    checkDocsButton: string;
    docsReadyCountText: string;
    modalDocsTitle: string;
    modalDocsSubtitle: string;
    modalRequiredDocsHeading: string;
    modalExtraNoteHeading: string;
    modalAskFarmerButton: string;
    modalCloseButton: string;
    tapToUpdateStatus: string;
    farmerChatName: string;
    farmerChatSubtitle: string;
    farmerChatWelcome: string[];
    farmerChatPlaceholder: string;
    farmerChatSend: string;
    farmerChatClear: string;
    farmerChatOpenAria: string;
    farmerChatCloseAria: string;
    readReplyAloud: string;
    stopReplyAloud: string;
    quickQuestionsLabel: string;
    footerNote: string;
    footerSecondary: string;
    categories: Record<SchemeCategory, string>;
  }
> = {
  en: {
    brandName: 'Jansathi AI',
    navDocuments: 'Documents',
    navFieldNotes: 'Village Desk',
    navSchemes: 'Schemes',
    heroKicker: 'Village Citizen Desk · Plain-Language Guide',
    heroTitle: 'Clear help for government schemes and family papers.',
    heroSubtitle:
      'Keep your land, identity, and ration papers organized in one calm place, see which benefits fit your household, and ask Kisan Mitra whenever a step feels confusing.',
    heroPhotoCaption: 'Gram Panchayat & Seva Kendra Route',
    heroPhotoSubcaption: 'Check papers before you walk to the taluka office.',
    ctaFindSchemes: 'Find Schemes',
    ctaMyDocuments: 'My Documents',
    ctaListenPage: 'Listen',
    ctaStopListening: 'Stop',
    heroSummaryDocsReady: 'documents marked ready',
    heroSummaryActiveSchemes: 'welfare schemes checked',
    heroCycleLabel: '2026–27 Rabi & Kharif notes',
    vaultTitle: 'Document Checklist Vault',
    vaultSubtitle:
      'Before visiting a Seva Kendra or Gram Panchayat desk, check which papers are already in your folder and which ones still need an update.',
    vaultReadinessLabel: 'Folder readiness',
    vaultPouchTipTitle: 'Before your office visit',
    vaultPouchTipBody:
      'Keep two photocopies of your Aadhaar and bank passbook in a waterproof sleeve, and carry the phone number linked to Aadhaar for OTP verification.',
    statusReady: 'Ready',
    statusPending: 'Pending',
    toggleToReady: 'Mark as Ready',
    toggleToPending: 'Mark as Pending',
    viewThreeStepGuide: 'How to get (3 steps)',
    hideThreeStepGuide: 'Close guide',
    whereToApplyLabel: 'Office',
    estimatedTimeLabel: 'Time',
    fieldBannerKicker: 'Seasonal Village Notes · Dec 2026',
    fieldBannerTitle: 'Local camps, dates, and helpline numbers',
    fieldBannerSubtitle:
      'Practical reminders shared by block coordinators so you do not make an extra trip.',
    schemesTitle: 'Government Scheme Finder',
    schemesSubtitle:
      'Choose what matters most to your household right now. Tap any scheme to check your saved documents against its requirements.',
    searchPlaceholder: 'Search by crop, house, hospital, or name...',
    clearSearch: 'Clear',
    noSchemesMatch: 'No schemes match what you typed.',
    resetFilters: 'Show all schemes',
    benefitLabel: 'Support amount',
    eligibilityHeading: 'Basic eligibility',
    checkDocsButton: 'Check needed documents',
    docsReadyCountText: 'ready in your folder',
    modalDocsTitle: 'Papers for this scheme',
    modalDocsSubtitle:
      'Tap any document below to mark it Ready once you have it in hand.',
    modalRequiredDocsHeading: 'Required documents',
    modalExtraNoteHeading: 'Local desk note',
    modalAskFarmerButton: 'Ask Kisan Mitra about this scheme',
    modalCloseButton: 'Done',
    tapToUpdateStatus: 'Tap to switch status',
    farmerChatName: 'Kisan Mitra',
    farmerChatSubtitle: 'Village scheme & paperwork helper',
    farmerChatWelcome: [
      'Namaste. Tell me what you need help with today.',
      'You can pick one of the common questions below, or type a scheme or paper name in everyday words.',
    ],
    farmerChatPlaceholder: 'Type e.g. PM-KISAN, 7/12, Ration Card...',
    farmerChatSend: 'Send',
    farmerChatClear: 'Reset',
    farmerChatOpenAria: 'Open Kisan Mitra village helper',
    farmerChatCloseAria: 'Close Kisan Mitra village helper',
    readReplyAloud: 'Listen',
    stopReplyAloud: 'Stop',
    quickQuestionsLabel: 'Common questions',
    footerNote: 'Jansathi AI · Readable in outdoor daylight, built for rural households.',
    footerSecondary: 'Helplines: Crop Insurance 14447 · PM-KISAN 155261',
    categories: {
      all: 'All',
      farming: 'Farming',
      housing: 'Housing',
      healthcare: 'Healthcare',
      'women-seniors': 'Women & Seniors',
    },
  },
  hi: {
    brandName: 'जनसाथी AI',
    navDocuments: 'दस्तावेज़',
    navFieldNotes: 'ग्राम चौपाल',
    navSchemes: 'योजनाएं',
    heroKicker: 'ग्रामीण नागरिक सहायता · सरल भाषा मार्गदर्शिका',
    heroTitle: 'सरकारी योजनाओं और घर के कागज़ात के लिए सीधी मदद।',
    heroSubtitle:
      'ज़मीन, पहचान और राशन के कागज़ात एक जगह सहेजें, अपने परिवार के लिए सही योजनाएं देखें और किसी भी उलझन में किसान मित्र से पूछें।',
    heroPhotoCaption: 'ग्राम पंचायत व सेवा केंद्र मार्ग',
    heroPhotoSubcaption: 'तहसील जाने से पहले अपने कागज़ यहीं जांच लें।',
    ctaFindSchemes: 'योजनाएं देखें',
    ctaMyDocuments: 'मेरे दस्तावेज़',
    ctaListenPage: 'सुनें',
    ctaStopListening: 'रोकें',
    heroSummaryDocsReady: 'दस्तावेज़ तैयार',
    heroSummaryActiveSchemes: 'योजनाएं सूचीबद्ध',
    heroCycleLabel: '2026–27 रबी व खरीफ जानकारी',
    vaultTitle: 'दस्तावेज़ जांच फ़ोल्डर',
    vaultSubtitle:
      'सेवा केंद्र या पंचायत जाने से पहले देख लें कि कौन से कागज़ आपके पास तैयार हैं और किन्हें बनवाना या सुधारना बाकी है।',
    vaultReadinessLabel: 'फ़ोल्डर तैयारी',
    vaultPouchTipTitle: 'दफ़्तर जाने से पहले की बात',
    vaultPouchTipBody:
      'आधार कार्ड और बैंक पासबुक की दो फोटोकापी साफ पन्नी में रखें और आधार से जुड़ा मोबाइल फोन साथ ले जाएं।',
    statusReady: 'तैयार है',
    statusPending: 'बाकी है',
    toggleToReady: 'तैयार करें',
    toggleToPending: 'बाकी चिह्नित करें',
    viewThreeStepGuide: 'कैसे बनवाएं (3 कदम)',
    hideThreeStepGuide: 'गाइड बंद करें',
    whereToApplyLabel: 'कार्यालय',
    estimatedTimeLabel: 'समय',
    fieldBannerKicker: 'मौसमी ग्राम सूचना · दिसंबर 2026',
    fieldBannerTitle: 'नज़दीकी शिविर, तारीखें और हेल्पलाइन',
    fieldBannerSubtitle:
      'गाँव स्तर की ज़रूरी जानकारियाँ ताकि आपको बार-बार चक्कर न लगाना पड़े।',
    schemesTitle: 'सरकारी योजना खोजक',
    schemesSubtitle:
      'अपने परिवार की ज़रूरत के हिसाब से श्रेणी चुनें। किसी भी योजना पर दबाकर देखें कि आपके कौन से कागज़ तैयार हैं।',
    searchPlaceholder: 'फसल, घर, अस्पताल या नाम से खोजें...',
    clearSearch: 'साफ़ करें',
    noSchemesMatch: 'आपके लिखे शब्दों से कोई योजना नहीं मिली।',
    resetFilters: 'सभी योजनाएं दिखाएं',
    benefitLabel: 'मिलने वाली सहायता',
    eligibilityHeading: 'बुनियादी पात्रता',
    checkDocsButton: 'ज़रूरी कागज़ जांचें',
    docsReadyCountText: 'फ़ोल्डर में तैयार',
    modalDocsTitle: 'इस योजना के ज़रूरी कागज़',
    modalDocsSubtitle:
      'जो कागज़ आपके हाथ में आ गया हो, उस पर दबाकर स्थिति तैयार करें।',
    modalRequiredDocsHeading: 'आवश्यक दस्तावेज़',
    modalExtraNoteHeading: 'स्थानीय सलाह',
    modalAskFarmerButton: 'किसान मित्र से इस योजना पर बात करें',
    modalCloseButton: 'पूर्ण हुआ',
    tapToUpdateStatus: 'स्थिति बदलने के लिए दबाएं',
    farmerChatName: 'किसान मित्र',
    farmerChatSubtitle: 'योजना व कागज़ात मार्गदर्शक',
    farmerChatWelcome: [
      'नमस्ते। बताएं आज किस योजना या कागज़ में मदद चाहिए।',
      'आप नीचे दिए आम सवालों में से चुन सकते हैं या आसान शब्दों में अपना सवाल लिख सकते हैं।',
    ],
    farmerChatPlaceholder: 'जैसे पीएम-किसान, 7/12, राशन कार्ड लिखें...',
    farmerChatSend: 'भेजें',
    farmerChatClear: 'नई बात',
    farmerChatOpenAria: 'किसान मित्र सहायक खोलें',
    farmerChatCloseAria: 'किसान मित्र सहायक बंद करें',
    readReplyAloud: 'सुनें',
    stopReplyAloud: 'रोकें',
    quickQuestionsLabel: 'आम सवाल',
    footerNote: 'जनसाथी AI · तेज धूप में साफ पढ़ने और सरल सहायता के लिए।',
    footerSecondary: 'हेल्पलाइन: फसल बीमा 14447 · पीएम-किसान 155261',
    categories: {
      all: 'सभी',
      farming: 'खेती',
      housing: 'आवास',
      healthcare: 'स्वास्थ्य',
      'women-seniors': 'महिलाएं व बुजुर्ग',
    },
  },
  mr: {
    brandName: 'जनसाथी AI',
    navDocuments: 'कागदपत्रे',
    navFieldNotes: 'गाव माहिती',
    navSchemes: 'योजना',
    heroKicker: 'ग्रामीण नागरिक मदत केंद्र · साध्या भाषेत माहिती',
    heroTitle: 'सरकारी योजना आणि घरच्या कागदपत्रांसाठी सोपी मदत.',
    heroSubtitle:
      'शेतीची, ओळखीची आणि रेशनची कागदपत्रे एका जागी नीट ठेवा, तुमच्या कुटुंबासाठी योग्य योजना पहा आणि शंका आल्यास शेतकरी मित्राला विचारा.',
    heroPhotoCaption: 'ग्रामपंचायत व आपले सरकार सेवा मार्ग',
    heroPhotoSubcaption: 'तहसीलला जाण्यापूर्वी तुमची कागदपत्रे इथे तपासा.',
    ctaFindSchemes: 'योजना पहा',
    ctaMyDocuments: 'माझी कागदपत्रे',
    ctaListenPage: 'ऐका',
    ctaStopListening: 'थांबवा',
    heroSummaryDocsReady: 'कागदपत्रे तयार',
    heroSummaryActiveSchemes: 'प्रमुख योजना',
    heroCycleLabel: '२०२६–२७ रब्बी व खरीप नोंदी',
    vaultTitle: 'कागदपत्र तपासणी दप्तर',
    vaultSubtitle:
      'सेतू केंद्र किंवा ग्रामपंचायतीमध्ये जाण्यापूर्वी तुमच्याकडे कोणती कागदपत्रे तयार आहेत आणि कोणती बाकी आहेत ते तपासा.',
    vaultReadinessLabel: 'दप्तर तयारी',
    vaultPouchTipTitle: 'कार्यालयात जाण्यापूर्वीची टीप',
    vaultPouchTipBody:
      'आधार कार्ड आणि बँक पासबुकच्या दोन झेरॉक्स प्रती प्लास्टिक पिशवीत ठेवा आणि OTP साठी आधारशी जोडलेला मोबाईल सोबत ठेवा.',
    statusReady: 'तयार आहे',
    statusPending: 'बाकी आहे',
    toggleToReady: 'तयार करा',
    toggleToPending: 'बाकी दाखवा',
    viewThreeStepGuide: 'कसे काढावे (3 टप्पे)',
    hideThreeStepGuide: 'माहिती बंद करा',
    whereToApplyLabel: 'कार्यालय',
    estimatedTimeLabel: 'वेळ',
    fieldBannerKicker: 'हंगामी गाव नोंदी · डिसेंबर २०२६',
    fieldBannerTitle: 'गावातील शिबिरे, तारखा आणि मदत क्रमांक',
    fieldBannerSubtitle:
      'तालुका कार्यालयाच्या अनावश्यक फेऱ्या वाचवण्यासाठी महत्त्वाच्या स्थानिक सूचना.',
    schemesTitle: 'सरकारी योजना शोधक',
    schemesSubtitle:
      'तुमच्या कुटुंबाच्या गरजेनुसार विभाग निवडा. कोणती कागदपत्रे लागतात हे पाहण्यासाठी योजनेवर क्लिक करा.',
    searchPlaceholder: 'पीक, घरकुल, दवाखाना किंवा नावाने शोधा...',
    clearSearch: 'पुसा',
    noSchemesMatch: 'तुम्ही लिहिलेल्या शब्दांशी जुळणारी योजना सापडली नाही.',
    resetFilters: 'सर्व योजना दाखवा',
    benefitLabel: 'अंदाजे लाभ',
    eligibilityHeading: 'प्राथमिक अटी',
    checkDocsButton: 'लागणारी कागदपत्रे पहा',
    docsReadyCountText: 'दप्तरात तयार',
    modalDocsTitle: 'या योजनेसाठी कागदपत्रे',
    modalDocsSubtitle:
      'तुमच्या हातात आलेल्या कागदपत्रावर दाबून त्याची स्थिती तयार करा.',
    modalRequiredDocsHeading: 'आवश्यक कागदपत्रे',
    modalExtraNoteHeading: 'स्थानिक कार्यालयाची टीप',
    modalAskFarmerButton: 'शेतकरी मित्राशी या योजनेवर बोला',
    modalCloseButton: 'पूर्ण झाले',
    tapToUpdateStatus: 'स्थिती बदलण्यासाठी दाबा',
    farmerChatName: 'शेतकरी मित्र',
    farmerChatSubtitle: 'योजना व कागदपत्र मदतनीस',
    farmerChatWelcome: [
      'नमस्कार. आज कोणत्या योजनेबद्दल किंवा कागदपत्राबद्दल मदत हवी आहे ते सांगा.',
      'खालील नेहमीच्या प्रश्नांपैकी एक निवडा किंवा साध्या शब्दांत तुमचा प्रश्न लिहा.',
    ],
    farmerChatPlaceholder: 'उदा. पीएम-किसान, ७/१२, रेशन कार्ड लिहा...',
    farmerChatSend: 'पाठवा',
    farmerChatClear: 'नवीन संवाद',
    farmerChatOpenAria: 'शेतकरी मित्र मदतनीस उघडा',
    farmerChatCloseAria: 'शेतकरी मित्र मदतनीस बंद करा',
    readReplyAloud: 'ऐका',
    stopReplyAloud: 'थांबवा',
    quickQuestionsLabel: 'नेहमीचे प्रश्न',
    footerNote: 'जनसाथी AI · उन्हातही स्पष्ट वाचता येणारे ग्रामीण नागरिक दप्तर.',
    footerSecondary: 'हेल्पलाइन: पीक विमा 14447 · पीएम-किसान 155261',
    categories: {
      all: 'सर्व',
      farming: 'शेती',
      housing: 'घरकुल',
      healthcare: 'आरोग्य',
      'women-seniors': 'महिला व ज्येष्ठ',
    },
  },
};

export const DOCUMENTS_DATA: DocumentGuideItem[] = [
  {
    id: 'aadhaar',
    iconName: 'credit-card',
    defaultStatus: 'ready',
    referenceHint: {
      en: '12-digit ID · Mobile & DBT linked',
      hi: '12-अंकीय पहचान · मोबाइल व DBT लिंक',
      mr: '१२-अंकी ओळख · मोबाईल व DBT जोडलेले',
    },
    lastChecked: {
      en: 'Checked 18 Nov 2026',
      hi: 'जांच: 18 नवम्बर 2026',
      mr: 'तपासणी: १८ नोव्हेंबर २०२६',
    },
    title: {
      en: 'Aadhaar Card',
      hi: 'आधार कार्ड',
      mr: 'आधार कार्ड',
    },
    subtitle: {
      en: 'Primary identity proof and bank account link (NPCI DBT) for direct transfers.',
      hi: 'पहचान और सरकारी राशि सीधे बैंक में पाने (DBT) के लिए मुख्य प्रमाण।',
      mr: 'ओळख आणि सरकारी अनुदान थेट बँकेत येण्यासाठी (DBT) मुख्य पुरावा.',
    },
    whereToGet: {
      en: 'Post Office, Bank branch, or Aadhaar Seva Kendra',
      hi: 'डाकघर, बैंक शाखा या आधार सेवा केंद्र',
      mr: 'पोस्ट ऑफिस, बँक शाखा किंवा आधार सेवा केंद्र',
    },
    estimatedTime: {
      en: '7–14 days for mobile update',
      hi: 'मोबाइल जोड़ने में 7–14 दिन',
      mr: 'मोबाईल अपडेटसाठी ७–१४ दिवस',
    },
    steps: {
      en: [
        'Take your Aadhaar card and the active SIM phone you use daily to link OTP alerts.',
        'At your bank branch, fill out the 1-page NPCI Aadhaar Seeding form so scheme installments do not bounce.',
        'Keep the printed 14-digit update receipt folded with your bank passbook.',
      ],
      hi: [
        'अपना आधार कार्ड और रोज़ इस्तेमाल होने वाला चालू मोबाइल फोन साथ ले जाएं।',
        'बैंक में जाकर 1 पन्ने का NPCI आधार सीडिंग फॉर्म भरें ताकि योजना की किस्त न रुके।',
        '14-अंकों वाली रसीद को संभाल कर बैंक पासबुक के साथ रखें।',
      ],
      mr: [
        'तुमचे आधार कार्ड आणि दररोज वापरत असलेला चालू मोबाईल क्रमांक सोबत न्या.',
        'बँकेत १ पानाचा NPCI आधार सीडिंग अर्ज भरा जेणेकरून हप्ते अडणार नाहीत.',
        '१४ अंकी पोचपावती बँक पासबुकसोबत जपून ठेवा.',
      ],
    },
  },
  {
    id: 'satbara',
    iconName: 'map',
    defaultStatus: 'pending',
    referenceHint: {
      en: 'Gat / Survey No. · Digitally signed',
      hi: 'खसरा / गट नंबर · डिजिटल हस्ताक्षरित',
      mr: 'गट / सर्व्हे क्र. · डिजिटल स्वाक्षरी',
    },
    lastChecked: {
      en: 'Renewal due · Kharif 2026',
      hi: 'नवीनीकरण बाकी · खरीफ 2026',
      mr: 'नूतनीकरण बाकी · खरीप २०२६',
    },
    title: {
      en: '7/12 Land Extract (Satbara)',
      hi: '7/12 भूमि अभिलेख (खतौनी / सातबारा)',
      mr: '७/१२ उतारा (सातबारा)',
    },
    subtitle: {
      en: 'Shows cultivable land ownership, co-owners, and seasonal crop entry.',
      hi: 'खेत के मालिकाना हक, हिस्सेदार और इस मौसम की बोई गई फसल का प्रमाण।',
      mr: 'शेतजमिनीची मालकी, हिस्सेदार आणि चालू हंगामातील पिकाची नोंद.',
    },
    whereToGet: {
      en: 'Village Talathi / Patwari Desk or Gram Panchayat CSC',
      hi: 'पटवारी / लेखपाल कार्यालय या ग्राम पंचायत CSC',
      mr: 'तलाठी कार्यालय किंवा ग्रामपंचायत आपले सरकार केंद्र',
    },
    estimatedTime: {
      en: 'Same day · ₹15–₹30 fee',
      hi: 'उसी दिन · ₹15–₹30 शुल्क',
      mr: 'त्याच दिवशी · ₹१५–₹३० शुल्क',
    },
    steps: {
      en: [
        'Write down your Survey / Gat number and village name before visiting the center.',
        'Ask specifically for a digitally signed 7/12 (or 8A / Khatauni) rather than an unsigned preview print.',
        'Check that your sown crop for the current season is recorded before crop insurance cut-off dates.',
      ],
      hi: [
        'केंद्र जाने से पहले अपने खेत का खसरा / गट नंबर और गाँव का नाम कागज़ पर लिख लें।',
        'बिना मुहर वाली कॉपी के बजाय डिजिटल हस्ताक्षर वाली 7/12 या खतौनी निकलवाएं।',
        'फसल बीमा की तारीख से पहले जांच लें कि इस मौसम की फसल चढ़ी हुई है।',
      ],
      mr: [
        'केंद्रात जाण्यापूर्वी तुमच्या शेताचा गट / सर्व्हे नंबर आणि गावाचे नाव लिहून ठेवा.',
        'साध्या प्रिंटऐवजी डिजिटल स्वाक्षरीचा अधिकृत ७/१२ आणि ८-अ उतारा मागून घ्या.',
        'पीक विमा भरण्यापूर्वी चालू हंगामातील पीक पेरा नोंदवला आहे का ते तपासा.',
      ],
    },
  },
  {
    id: 'income',
    iconName: 'file-text',
    defaultStatus: 'pending',
    referenceHint: {
      en: 'Tehsil QR Certificate · 1-year validity',
      hi: 'तहसील QR प्रमाण पत्र · 1 वर्ष मान्य',
      mr: 'तहसील QR दाखला · १ वर्ष वैधता',
    },
    lastChecked: {
      en: 'Expired Mar 2026 · Re-apply',
      hi: 'मार्च 2026 में समाप्त · नया बनवाएं',
      mr: 'मार्च २०२६ मध्ये मुदत संपली',
    },
    title: {
      en: 'Income Certificate',
      hi: 'आय प्रमाण पत्र',
      mr: 'उत्पन्नाचा दाखला',
    },
    subtitle: {
      en: 'Verifies annual household income for housing grants, pensions, and student aid.',
      hi: 'आवास अनुदान, पेंशन और छात्रवृत्ति के लिए परिवार की सालाना आमदनी का प्रमाण।',
      mr: 'घरकुल अनुदान, पेन्शन आणि शिष्यवृत्तीसाठी कुटुंबाच्या वार्षिक उत्पन्नाचा पुरावा.',
    },
    whereToGet: {
      en: 'Tehsil Office or Setu / Maha-e-Seva Kendra',
      hi: 'तहसील कार्यालय या नज़दीकी लोकसेवा / CSC केंद्र',
      mr: 'तहसील कार्यालय किंवा सेतू / महा-ई-सेवा केंद्र',
    },
    estimatedTime: {
      en: '7–10 working days',
      hi: '7–10 कार्यदिवस',
      mr: '७–१० कामाचे दिवस',
    },
    steps: {
      en: [
        'Gather Aadhaar, Ration Card copy, one passport photo, and a signed self-declaration form.',
        'Submit at the local Seva Kendra; the Talathi or Lekhpal verifies household earnings locally.',
        'Collect the QR-coded printout and keep a photo of it saved on your phone.',
      ],
      hi: [
        'आधार, राशन कार्ड, 1 पासपोर्ट फोटो और हस्ताक्षरित स्व-घोषणा पत्र साथ रखें।',
        'सेवा केंद्र में आवेदन दें; स्थानीय लेखपाल / पटवारी जांच कर रिपोर्ट आगे भेजेंगे।',
        '7–10 दिन में QR कोड वाला प्रमाण पत्र लें और उसकी फोटो फोन में भी रखें।',
      ],
      mr: [
        'आधार कार्ड, रेशन कार्ड प्रत, १ पासपोर्ट फोटो आणि स्वाक्षरी केलेले स्वयंघोषणापत्र सोबत ठेवा.',
        'सेतू केंद्रात अर्ज दाखल करा; तलाठी अहवालानंतर दाखला मंजूर होतो.',
        '७–१० दिवसांत QR कोड असलेला दाखला घेऊन त्याचा फोटो फोनमध्ये जतन करा.',
      ],
    },
  },
  {
    id: 'ration',
    iconName: 'users',
    defaultStatus: 'ready',
    referenceHint: {
      en: '12-digit RC · PHH / Antyodaya',
      hi: '12-अंकीय कार्ड · पात्र गृहस्थी / अंत्योदय',
      mr: '१२-अंकी कार्ड · प्राधान्य / अंत्योदय',
    },
    lastChecked: {
      en: 'e-KYC done 04 Oct 2026',
      hi: 'e-KYC पूर्ण: 04 अक्टूबर 2026',
      mr: 'e-KYC पूर्ण: ०४ ऑक्टोबर २०२६',
    },
    title: {
      en: 'Ration Card',
      hi: 'राशन कार्ड',
      mr: 'रेशन कार्ड (शिधापत्रिका)',
    },
    subtitle: {
      en: 'Lists every household member for monthly grain, Ayushman health cover, and housing.',
      hi: 'मासिक राशन, आयुष्मान इलाज और आवास योजना के लिए पूरे परिवार की सूची।',
      mr: 'मासिक धान्य, आयुष्मान उपचार आणि घरकुल योजनेसाठी संपूर्ण कुटुंबाची नोंद.',
    },
    whereToGet: {
      en: 'Fair Price Shop (e-KYC) or Tehsil Civil Supplies Desk',
      hi: 'सरकारी राशन दुकान (e-KYC) या तहसील खाद्य विभाग',
      mr: 'स्वस्त धान्य दुकान (e-KYC) किंवा तहसील पुरवठा विभाग',
    },
    estimatedTime: {
      en: '15–30 days for adding a member',
      hi: 'नया नाम जोड़ने में 15–30 दिन',
      mr: 'नाव वाढवण्यासाठी १५–३० दिवस',
    },
    steps: {
      en: [
        'Collect Aadhaar cards of every family member plus the senior woman head’s bank passbook.',
        'Complete thumb/OTP e-KYC at your local Fair Price Shop so no family name is paused.',
        'Check spelling of names against Aadhaar—this makes Ayushman Bharat approval instant.',
      ],
      hi: [
        'परिवार के सभी सदस्यों के आधार कार्ड और मुखिया महिला की बैंक पासबुक इकट्ठा करें।',
        'राशन दुकान पर जाकर परिवार के हर सदस्य की अंगूठा या OTP वाली e-KYC पूरी कराएं।',
        'सभी नाम आधार से मिलाकर देखें—इससे आयुष्मान कार्ड बिना रुकावट बन जाता है।',
      ],
      mr: [
        'कुटुंबातील सर्व सदस्यांची आधार कार्ड आणि कुटुंब प्रमुख महिलेचे बँक पासबुक एकत्र ठेवा.',
        'रेशन दुकानावर जाऊन सर्व सदस्यांची अंगठ्याची e-KYC पूर्ण करून घ्या.',
        'आधार आणि रेशन कार्डवरील नावे सारखी असल्यास आयुष्मान कार्ड लगेच तयार होते.',
      ],
    },
  },
];

export const FIELD_NOTES_DATA: FieldNoteItem[] = [
  {
    id: 'rabi-insurance',
    tag: {
      en: 'Crop Window',
      hi: 'फसल समय सीमा',
      mr: 'पीक मुदत',
    },
    title: {
      en: 'Rabi crop insurance enrollment closes 31 Dec',
      hi: 'रबी फसल बीमा पंजीकरण 31 दिसंबर तक खुला है',
      mr: 'रब्बी पीक विमा नोंदणी ३१ डिसेंबरपर्यंत सुरू',
    },
    detail: {
      en: 'Carry your updated 7/12 sowing note and Aadhaar to the bank or CSC before the final week rush.',
      hi: 'आखिरी हफ्ते की भीड़ से पहले अपना ताज़ा 7/12 और आधार कार्ड लेकर बैंक या CSC जाएं।',
      mr: 'शेवटच्या आठवड्याची गर्दी टाळण्यासाठी ७/१२ पीक पेरा आणि आधार घेऊन बँक किंवा CSC केंद्रात जा.',
    },
    meta: {
      en: 'Helpline 14447 · Report rain loss in 72 hrs',
      hi: 'हेल्पलाइन 14447 · नुकसान सूचना 72 घंटे में दें',
      mr: 'हेल्पलाइन १४४४७ · नुकसानीची नोंद ७२ तासांत',
    },
  },
  {
    id: 'thursday-camp',
    tag: {
      en: 'Gram Panchayat Desk',
      hi: 'ग्राम पंचायत शिविर',
      mr: 'ग्रामपंचायत शिबिर',
    },
    title: {
      en: 'Weekly e-KYC & Ayushman check every Thursday',
      hi: 'हर गुरुवार पंचायत भवन में e-KYC और आयुष्मान सहायता',
      mr: 'दर गुरुवारी ग्रामपंचायतीत e-KYC व आयुष्मान मदत',
    },
    detail: {
      en: 'Block operators verify PM-KISAN DBT seeding and print Ayushman cards at zero card fee.',
      hi: 'पंचायत सहायक पीएम-किसान बैंक सीडिंग जांचते हैं और निशुल्क आयुष्मान कार्ड बनाते हैं।',
      mr: 'पीएम-किसान बँक जोडणी तपासणी आणि मोफत आयुष्मान कार्ड काढण्याची सोय उपलब्ध असते.',
    },
    meta: {
      en: '10:30 AM – 4:00 PM · Bring linked phone',
      hi: 'सुबह 10:30 – शाम 4:00 · जुड़ा मोबाइल लाएं',
      mr: 'सकाळी १०:३० – दुपारी ४:०० · मोबाईल सोबत न्या',
    },
  },
  {
    id: 'awaas-survey',
    tag: {
      en: 'Housing Verification',
      hi: 'आवास सूची जांच',
      mr: 'घरकुल पडताळणी',
    },
    title: {
      en: 'Check Awaas+ priority list with your Gram Sevak',
      hi: 'ग्राम सचिव के पास आवास+ सूची में अपने परिवार का नाम जांचें',
      mr: 'ग्रामसेवकाकडे आवास+ यादीत कुटुंबाचे नाव तपासा',
    },
    detail: {
      en: 'If your home walls were damaged in monsoon rains, ask for a fresh photo inspection entry.',
      hi: 'यदि मानसून में कच्चे घर को नुकसान हुआ हो, तो ग्राम सभा में नई जांच दर्ज कराएं।',
      mr: 'पावसाळ्यात कच्च्या घराचे नुकसान झाले असल्यास ग्रामसभेत नवीन सर्वेक्षण नोंदवून घ्या.',
    },
    meta: {
      en: 'Requires Ration Card & Income Proof',
      hi: 'राशन कार्ड और आय प्रमाण साथ रखें',
      mr: 'रेशन कार्ड व उत्पन्नाचा दाखला आवश्यक',
    },
  },
];

export const SCHEMES_DATA: WelfareScheme[] = [
  {
    id: 'pm-kisan',
    category: 'farming',
    categoryLabel: { en: 'Farming', hi: 'खेती', mr: 'शेती' },
    authorityLabel: {
      en: 'Central Farmer Support',
      hi: 'केंद्रीय किसान सम्मान सहायता',
      mr: 'केंद्र सरकार शेतकरी मदत',
    },
    cycleWindow: {
      en: 'Dec 2026 – Mar 2027 installment cycle',
      hi: 'दिसंबर 2026 – मार्च 2027 किस्त चक्र',
      mr: 'डिसेंबर २०२६ – मार्च २०२७ हप्ता कालावधी',
    },
    title: {
      en: 'PM-KISAN Samman Nidhi',
      hi: 'पीएम-किसान सम्मान निधि योजना',
      mr: 'पीएम-किसान सन्मान निधी योजना',
    },
    benefitAmount: {
      en: '₹6,000',
      hi: '₹6,000',
      mr: '₹6,000',
    },
    benefitFrequency: {
      en: 'per year in 3 installments of ₹2,000',
      hi: 'प्रति वर्ष (₹2,000 की तीन किस्तों में)',
      mr: 'दरवर्षी (₹२,००० च्या तीन हप्त्यांत)',
    },
    summary: {
      en: 'Sent straight to the farmer’s Aadhaar-seeded bank account to help with seeds, fertilizer, and small tools before sowing.',
      hi: 'बुवाई के समय खाद-बीज और खेती के खर्च के लिए सीधे किसान के आधार-लिंक्ड बैंक खाते में सहायता।',
      mr: 'पेरणीच्या वेळी बियाणे, खते आणि शेतीच्या खर्चासाठी थेट आधार-लिंक्ड बँक खात्यात मदत.',
    },
    eligibility: {
      en: [
        'Farmer household with cultivable land recorded on 7/12 or Khatauni',
        'Aadhaar e-KYC and bank DBT seeding completed',
        'One beneficiary per landholding family',
      ],
      hi: [
        'खेती योग्य ज़मीन 7/12 या खतौनी में किसान के नाम दर्ज हो',
        'आधार e-KYC और बैंक DBT सीडिंग पूरी होनी चाहिए',
        'एक भूमिधारक परिवार में एक सदस्य को लाभ',
      ],
      mr: [
        '७/१२ उताऱ्यावर शेतजमीन कुटुंबाच्या नावावर नोंदवलेली असावी',
        'आधार e-KYC आणि बँक DBT जोडणी पूर्ण हवी',
        'एका जमीनधारक कुटुंबातील एका व्यक्तीस लाभ',
      ],
    },
    requiredDocs: ['aadhaar', 'satbara'],
    extraNotes: {
      en: 'If an installment stopped, check "Beneficiary Status" at your Gram Panchayat CSC using your Aadhaar number—9 out of 10 holds are due to missing bank DBT seeding.',
      hi: 'यदि पिछली किस्त रुक गई हो, तो CSC केंद्र में आधार से स्थिति जांचें—अधिकतर मामले बैंक DBT न होने से रुकते हैं।',
      mr: 'हप्ता थांबला असल्यास CSC केंद्रात आधार नंबरवरून स्थिती तपासा—बहुतेक प्रकरणे बँक DBT नसल्यामुळे अडकतात.',
    },
  },
  {
    id: 'ayushman',
    category: 'healthcare',
    categoryLabel: { en: 'Healthcare', hi: 'स्वास्थ्य', mr: 'आरोग्य' },
    authorityLabel: {
      en: 'Cashless Hospital Cover',
      hi: 'निशुल्क अस्पताल इलाज योजना',
      mr: 'मोफत रुग्णालय उपचार योजना',
    },
    cycleWindow: {
      en: 'Open year-round · Includes 70+ Vaya Vandana',
      hi: 'साल भर खुला · 70+ वय वंदना कार्ड शामिल',
      mr: 'वर्षभर सुरू · ७०+ वय वंदना कार्ड समाविष्ट',
    },
    title: {
      en: 'Ayushman Bharat (PM-JAY)',
      hi: 'आयुष्मान भारत (जन आरोग्य योजना)',
      mr: 'आयुष्मान भारत (जन आरोग्य योजना)',
    },
    benefitAmount: {
      en: '₹5,00,000',
      hi: '₹5,00,000',
      mr: '₹5,00,000',
    },
    benefitFrequency: {
      en: 'cashless care per family each year',
      hi: 'प्रति परिवार प्रति वर्ष निशुल्क इलाज',
      mr: 'प्रति कुटुंब दरवर्षी मोफत उपचार',
    },
    summary: {
      en: 'Covers surgery, medicines, diagnostics, and hospital room stays at listed government and private hospitals without cash payment.',
      hi: 'सरकारी और पैनल के निजी अस्पतालों में ऑपरेशन, दवा, जांच और भर्ती का खर्च बिना नकद दिए पूरा माफ़।',
      mr: 'शासकीय आणि नोंदणीकृत खाजगी रुग्णालयांत शस्त्रक्रिया, औषधे व उपचारांचा खर्च रोख पैसे न देता मोफत.',
    },
    eligibility: {
      en: [
        'Rural families on SECC list or holding Priority / Antyodaya Ration Card',
        'Every senior citizen aged 70 or above qualifies regardless of income',
        'No cap on family members or pre-existing conditions',
      ],
      hi: [
        'राशन कार्ड (अंत्योदय / पात्र गृहस्थी) या SECC सूची वाले परिवार',
        '70 वर्ष से ऊपर के हर बुजुर्ग बिना आय सीमा के पात्र हैं',
        'परिवार के सभी सदस्यों के लिए मान्य, उम्र की सीमा नहीं',
      ],
      mr: [
        'प्राधान्य किंवा अंत्योदय रेशन कार्ड धारक किंवा SECC यादीतील कुटुंबे',
        '७० वर्षांवरील सर्व ज्येष्ठ नागरिक उत्पन्नाची अट न ठेवता पात्र',
        'कुटुंबातील सर्व सदस्यांना संरक्षण, वयाची मर्यादा नाही',
      ],
    },
    requiredDocs: ['aadhaar', 'ration'],
    extraNotes: {
      en: 'Ask your ASHA worker or Gram Panchayat CSC to print your family PVC card before an emergency so admission takes minutes.',
      hi: 'अस्पताल की ज़रूरत पड़ने से पहले ही आशा दीदी या पंचायत CSC से परिवार के सभी कार्ड बनवा लें।',
      mr: 'तातडीची गरज पडण्यापूर्वीच आशा ताई किंवा ग्रामपंचायत CSC कडून कुटुंबाचे कार्ड काढून ठेवा.',
    },
  },
  {
    id: 'pmfby',
    category: 'farming',
    categoryLabel: { en: 'Farming', hi: 'खेती', mr: 'शेती' },
    authorityLabel: {
      en: 'Crop Protection Insurance',
      hi: 'फसल बीमा सुरक्षा योजना',
      mr: 'पीक विमा संरक्षण योजना',
    },
    cycleWindow: {
      en: 'Rabi cut-off: 31 Dec 2026',
      hi: 'रबी अंतिम तिथि: 31 दिसंबर 2026',
      mr: 'रब्बी अंतिम मुदत: ३१ डिसेंबर २०२६',
    },
    title: {
      en: 'PM Fasal Bima Yojana (PMFBY)',
      hi: 'प्रधानमंत्री फसल बीमा योजना',
      mr: 'प्रधानमंत्री पीक विमा योजना',
    },
    benefitAmount: {
      en: 'Full Sum Insured',
      hi: 'पूर्ण फसल मूल्य सुरक्षा',
      mr: 'संपूर्ण पीक विमा संरक्षण',
    },
    benefitFrequency: {
      en: 'farmer pays only 1.5%–2% share',
      hi: 'किसान का हिस्सा केवल 1.5%–2%',
      mr: 'शेतकरी हिस्सा फक्त १.५% ते २%',
    },
    summary: {
      en: 'Compensates farmers when unseasonal rain, hail, drought, or pests damage standing or harvested crops.',
      hi: 'बेमौसम बारिश, ओलावृष्टि, सूखा या कीट से खड़ी या कटी फसल खराब होने पर नुकसान की भरपाई।',
      mr: 'अवकाळी पाऊस, गारपीट, दुष्काळ किंवा किडीमुळे पिकाचे नुकसान झाल्यास भरपाई मिळते.',
    },
    eligibility: {
      en: [
        'All farmers growing notified crops in the taluka (with or without bank loan)',
        'Tenant farmers with a signed local lease agreement',
        'Enroll before seasonal Kharif (July) or Rabi (December) deadline',
      ],
      hi: [
        'अधिसूचित फसल उगाने वाले सभी किसान (ऋणी व बिना कर्ज वाले दोनों)',
        'बटाईदार किसान वैध किरायानामा / सहमति पत्र के साथ पात्र',
        'खरीफ (जुलाई) या रबी (दिसंबर) की तय तारीख से पहले पंजीकरण',
      ],
      mr: [
        'अधिसूचित पिके घेणारे सर्व शेतकरी (कर्जदार व बिगर-कर्जदार)',
        'भाडेपट्टीवर शेती करणारे शेतकरीही वैध करारासह पात्र',
        'खरीप (जुलै) किंवा रब्बी (डिसेंबर) मुदतीपूर्वी अर्ज आवश्यक',
      ],
    },
    requiredDocs: ['aadhaar', 'satbara'],
    extraNotes: {
      en: 'Call toll-free 14447 within 72 hours of sudden hail or flood damage and take clear photos of the field.',
      hi: 'ओलावृष्टि या बाढ़ से नुकसान के 72 घंटे के अंदर 14447 पर कॉल करें और खेत की साफ फोटो खींच लें।',
      mr: 'अवकाळी पाऊस किंवा गारपिटीनंतर ७२ तासांत १४४४७ वर कळवा आणि शेताचे स्पष्ट फोटो काढून ठेवा.',
    },
  },
  {
    id: 'pmay-g',
    category: 'housing',
    categoryLabel: { en: 'Housing', hi: 'आवास', mr: 'घरकुल' },
    authorityLabel: {
      en: 'Rural Pucca Home Grant',
      hi: 'ग्रामीण पक्का मकान अनुदान',
      mr: 'ग्रामीण घरकुल अनुदान',
    },
    cycleWindow: {
      en: 'Gram Sabha priority verification',
      hi: 'ग्राम सभा प्राथमिकता सत्यापन',
      mr: 'ग्रामसभा प्राधान्य यादीनुसार',
    },
    title: {
      en: 'PM Awas Yojana – Gramin',
      hi: 'प्रधानमंत्री आवास योजना – ग्रामीण',
      mr: 'प्रधानमंत्री आवास योजना – ग्रामीण',
    },
    benefitAmount: {
      en: '₹1,20,000',
      hi: '₹1,20,000',
      mr: '₹1,20,000',
    },
    benefitFrequency: {
      en: 'grant (₹1,30,000 in hilly / tribal blocks)',
      hi: 'अनुदान (पहाड़ी क्षेत्रों में ₹1,30,000)',
      mr: 'अनुदान (डोंगराळ भागात ₹१,३०,०००)',
    },
    summary: {
      en: 'Released in three construction stages to build a weather-safe pucca home with kitchen and toilet support.',
      hi: 'कच्चे या जर्जर घर वाले परिवारों को रसोई और शौचालय के साथ सुरक्षित पक्का घर बनाने के लिए तीन किस्तों में मदद।',
      mr: 'कच्च्या किंवा मोडकळीस आलेल्या घरात राहणाऱ्या कुटुंबांना पक्के घरकुल बांधण्यासाठी तीन टप्प्यांत मदत.',
    },
    eligibility: {
      en: [
        'Rural household in a kutcha house or without a permanent roof',
        'Listed in Awaas+ or SECC Gram Sabha priority register',
        'No existing pucca house owned by any family member',
      ],
      hi: [
        'कच्चे मकान या बिना छत के रहने वाले ग्रामीण परिवार',
        'आवास+ (Awaas+) या ग्राम सभा प्राथमिकता सूची में नाम दर्ज हो',
        'परिवार के किसी सदस्य के पास पहले से पक्का घर न हो',
      ],
      mr: [
        'कच्च्या घरात राहणारे किंवा बेघर ग्रामीण कुटुंब',
        'आवास+ (Awaas+) किंवा ग्रामसभा यादीत नाव नोंदवलेले असावे',
        'कुटुंबाच्या नावावर इतरत्र पक्के घर नसावे',
      ],
    },
    requiredDocs: ['aadhaar', 'ration', 'income'],
    extraNotes: {
      en: 'Beneficiaries also receive 90–95 MGNREGA wage days and ₹12,000 under Swachh Bharat for a household toilet.',
      hi: 'इसके साथ मनरेगा के तहत 90–95 दिन की मज़दूरी और शौचालय के लिए ₹12,000 अतिरिक्त दिए जाते हैं।',
      mr: 'याशिवाय मनरेगा अंतर्गत ९०–९५ दिवसांची मजुरी आणि शौचालयासाठी ₹१२,००० वेगळे मिळतात.',
    },
  },
  {
    id: 'lakhpati-didi',
    category: 'women-seniors',
    categoryLabel: { en: 'Women & Seniors', hi: 'महिलाएं व बुजुर्ग', mr: 'महिला व ज्येष्ठ' },
    authorityLabel: {
      en: 'Women Self-Help Livelihood',
      hi: 'महिला स्वयं सहायता आजीविका',
      mr: 'महिला बचत गट उपजीविका',
    },
    cycleWindow: {
      en: 'Via village Sakhi Mandal / SHG',
      hi: 'गाँव की सखी मंडल / SHG के माध्यम से',
      mr: 'गावातील सखी मंडळ / बचत गटामार्फत',
    },
    title: {
      en: 'Lakhpati Didi & SHG Support',
      hi: 'लखपति दीदी एवं महिला समूह सहायता',
      mr: 'लखपती दीदी व महिला बचत गट मदत',
    },
    benefitAmount: {
      en: 'Up to ₹5 Lakh',
      hi: '₹5 लाख तक',
      mr: '₹५ लाखांपर्यंत',
    },
    benefitFrequency: {
      en: 'low-interest group loan & skill training',
      hi: 'कम ब्याज ऋण व निशुल्क कौशल प्रशिक्षण',
      mr: 'अल्प व्याज कर्ज व मोफत प्रशिक्षण',
    },
    summary: {
      en: 'Supports rural women in Self-Help Groups to grow dairy, tailoring, spice-making, or farm equipment rental businesses.',
      hi: 'स्वयं सहायता समूह से जुड़ी महिलाओं को डेयरी, सिलाई, मसाला-पापड़ या कृषि सेवा काम शुरू करने के लिए ऋण व ट्रेनिंग।',
      mr: 'बचत गटातील महिलांना दुग्धव्यवसाय, शिवणकाम, मसाले उद्योग किंवा कृषी अवजार केंद्रासाठी कर्ज व प्रशिक्षण.',
    },
    eligibility: {
      en: [
        'Active member of a registered village Self-Help Group (SHG)',
        'Completed at least 3–6 months of regular group savings',
        'Simple group business plan prepared with CRP Didi',
      ],
      hi: [
        'पंजीकृत ग्राम स्वयं सहायता समूह (SHG) की सक्रिय सदस्य',
        'समूह में कम से कम 3–6 महीने की नियमित बचत पूरी हो',
        'सीआरपी दीदी की मदद से छोटा कार्य-योजना प्रस्ताव तैयार हो',
      ],
      mr: [
        'नोंदणीकृत महिला बचत गटाची सक्रिय सदस्य असणे आवश्यक',
        'गटात किमान ३ ते ६ महिने नियमित बचत केलेली असावी',
        'सखी ताईंच्या मदतीने व्यवसायाचा साधा आराखडा तयार असावा',
      ],
    },
    requiredDocs: ['aadhaar', 'ration', 'income'],
    extraNotes: {
      en: 'Speak to your village Gram Sangathan secretary to join an existing 10-woman SHG or start a new one.',
      hi: 'किसी चलते हुए 10-महिला समूह से जुड़ने के लिए अपने गाँव की ग्राम संगठन सखी से संपर्क करें।',
      mr: 'चालू असलेल्या १० महिलांच्या बचत गटात सहभागी होण्यासाठी गावातील ग्रामसंघ सखींशी बोला.',
    },
  },
  {
    id: 'ignoaps',
    category: 'women-seniors',
    categoryLabel: { en: 'Women & Seniors', hi: 'महिलाएं व बुजुर्ग', mr: 'महिला व ज्येष्ठ' },
    authorityLabel: {
      en: 'Monthly Senior Pension',
      hi: 'मासिक वृद्धावस्था पेंशन',
      mr: 'मासिक ज्येष्ठ निवृत्तीवेतन',
    },
    cycleWindow: {
      en: 'Monthly DBT transfer · Age 60+',
      hi: 'मासिक DBT भुगतान · आयु 60+',
      mr: 'दरमहा DBT पेन्शन · वय ६०+',
    },
    title: {
      en: 'National Old Age Pension (IGNOAPS)',
      hi: 'इंदिरा गांधी राष्ट्रीय वृद्धावस्था पेंशन',
      mr: 'इंदिरा गांधी राष्ट्रीय वृद्धापकाळ निवृत्तीवेतन',
    },
    benefitAmount: {
      en: '₹500–₹1,500',
      hi: '₹500–₹1,500',
      mr: '₹५००–₹१,५००',
    },
    benefitFrequency: {
      en: 'every month (with state top-up)',
      hi: 'हर महीने (राज्य सहायता सहित)',
      mr: 'दरमहा (राज्य सरकारच्या वाढीव मदतीसह)',
    },
    summary: {
      en: 'Dependable monthly support transferred directly to the bank or post office account of senior citizens from low-income families.',
      hi: 'कम आय वाले ग्रामीण परिवारों के बुजुर्गों के बैंक या डाकघर खाते में हर महीने सीधे आने वाली पेंशन।',
      mr: 'कमी उत्पन्न गटातील ज्येष्ठ नागरिकांच्या बँक किंवा पोस्ट खात्यात दरमहा थेट जमा होणारी पेन्शन.',
    },
    eligibility: {
      en: [
        'Age 60 years or above (higher rate after age 80)',
        'Household under BPL or state low-income limit',
        'Active Aadhaar-linked single or joint bank/post account',
      ],
      hi: [
        'आयु 60 वर्ष या अधिक हो (80+ आयु पर अधिक राशि)',
        'परिवार BPL या राज्य की तय कम आय सीमा में आता हो',
        'आधार से जुड़ा बैंक या डाकघर खाता सक्रिय हो',
      ],
      mr: [
        'वय ६० वर्षे किंवा त्याहून अधिक (८०+ साठी वाढीव दर)',
        'कुटुंब BPL किंवा राज्याच्या अल्प उत्पन्न मर्यादेत असावे',
        'आधारशी जोडलेले बँक किंवा पोस्ट खाते चालू असावे',
      ],
    },
    requiredDocs: ['aadhaar', 'income', 'ration'],
    extraNotes: {
      en: 'Submit your age proof, income certificate, and bank passbook at the Gram Panchayat or Sanjay Gandhi Niradhar / Tehsil desk.',
      hi: 'आयु प्रमाण, आय प्रमाण पत्र और बैंक पासबुक ग्राम पंचायत या तहसील के सामाजिक सुरक्षा पटल पर जमा करें।',
      mr: 'वयाचा पुरावा, उत्पन्नाचा दाखला आणि बँक पासबुक ग्रामपंचायत किंवा तहसील संजय गांधी निराधार कक्षात जमा करा.',
    },
  },
];

export const QUICK_PROMPTS: QuickPrompt[] = [
  {
    id: 'pm-kisan-eligibility',
    label: {
      en: 'PM-KISAN Eligibility',
      hi: 'पीएम-किसान पात्रता',
      mr: 'पीएम-किसान पात्रता',
    },
    query: {
      en: 'Who is eligible for PM-KISAN and how do I keep installments active?',
      hi: 'पीएम-किसान के लिए कौन पात्र है और किस्त चालू कैसे रखें?',
      mr: 'पीएम-किसानसाठी कोण पात्र आहे आणि हप्ता सुरू कसा ठेवावा?',
    },
    replyBullets: {
      en: [
        'Who qualifies: Farmer families whose cultivable land is recorded in their name (7/12 or Khatauni).',
        'Support amount: ₹6,000 per year, sent as three ₹2,000 installments directly to your bank.',
        'Important check: Make sure your Aadhaar e-KYC and bank NPCI DBT seeding are both active.',
        'Where to check: Any Gram Panchayat CSC center can verify your status in 2 minutes using Aadhaar.',
      ],
      hi: [
        'पात्रता: ऐसे किसान परिवार जिनके नाम पर खेती योग्य ज़मीन (7/12 या खतौनी) दर्ज है।',
        'राशि: साल में ₹6,000 (हर 4 महीने में ₹2,000 की तीन किस्तें) सीधे खाते में।',
        'ज़रूरी जांच: आधार e-KYC और बैंक की NPCI DBT सीडिंग दोनों चालू होने चाहिए।',
        'कहाँ देखें: ग्राम पंचायत CSC केंद्र पर आधार नंबर से 2 मिनट में स्थिति पता चल जाती है।',
      ],
      mr: [
        'पात्रता: ज्या शेतकरी कुटुंबाच्या नावावर ७/१२ उताऱ्यावर शेतजमीन नोंदवलेली आहे.',
        'लाभ: दरवर्षी ₹६,००० (₹२,००० चे तीन हप्ते) थेट बँक खात्यात जमा होतात.',
        'महत्त्वाची तपासणी: तुमची आधार e-KYC आणि बँक NPCI DBT जोडणी दोन्ही पूर्ण असावे.',
        'कुठे तपासावे: ग्रामपंचायत CSC केंद्रावर आधार क्रमांकावरून २ मिनिटांत स्थिती कळते.',
      ],
    },
  },
  {
    id: 'ration-card-docs',
    label: {
      en: 'Documents for Ration Card',
      hi: 'राशन कार्ड के दस्तावेज़',
      mr: 'रेशन कार्ड कागदपत्रे',
    },
    query: {
      en: 'What papers are needed for a Ration Card update or new card?',
      hi: 'राशन कार्ड बनवाने या नाम जुड़वाने के लिए कौन से कागज़ चाहिए?',
      mr: 'रेशन कार्ड अपडेट करण्यासाठी किंवा नवीन काढण्यासाठी कोणती कागदपत्रे लागतात?',
    },
    replyBullets: {
      en: [
        'Aadhaar copies of every family member living in the household (including children).',
        'Bank passbook copy of the eldest woman head of the family.',
        'Two passport photos and an Income Certificate from the Tehsil / Seva Kendra.',
        'Next step: Do thumb/OTP e-KYC at your Fair Price Shop so Ayushman Bharat linking works smoothly.',
      ],
      hi: [
        'परिवार के हर सदस्य (बच्चों सहित) के आधार कार्ड की फोटोकापी।',
        'परिवार की वरिष्ठ महिला मुखिया की बैंक पासबुक की प्रति।',
        'मुखिया के 2 पासपोर्ट फोटो और तहसील का आय प्रमाण पत्र।',
        'अगला कदम: अपनी राशन दुकान पर e-KYC पूरा कराएं ताकि आयुष्मान भारत में नाम अपने आप दिखे।',
      ],
      mr: [
        'कुटुंबातील सर्व सदस्यांच्या (लहान मुलांसह) आधार कार्डची झेरॉक्स प्रत.',
        'कुटुंबातील ज्येष्ठ महिला प्रमुखाच्या बँक पासबुकची प्रत.',
        '२ पासपोर्ट फोटो आणि तहसील कार्यालयाचा उत्पन्नाचा दाखला.',
        'पुढचा टप्पा: तुमच्या रेशन दुकानावर e-KYC पूर्ण करा जेणेकरून आयुष्मान कार्ड सहज मिळेल.',
      ],
    },
  },
  {
    id: 'crop-insurance-help',
    label: {
      en: 'Crop Insurance Help',
      hi: 'फसल बीमा मदद',
      mr: 'पीक विमा मदत',
    },
    query: {
      en: 'How does Crop Insurance (PMFBY) work if rain damages crops?',
      hi: 'बारिश या ओले से फसल खराब होने पर फसल बीमा (PMFBY) कैसे मदद करता है?',
      mr: 'पाऊस किंवा गारपिटीने नुकसान झाल्यास पीक विमा (PMFBY) कशी मदत करतो?',
    },
    replyBullets: {
      en: [
        'Low farmer cost: You pay only 2% for Kharif and 1.5% for Rabi crops; the government covers the rest.',
        'Papers needed: Aadhaar Card, 7/12 with current crop entry, and bank passbook.',
        'If weather hits: Call helpline 14447 within 72 hours and keep clear photos of damaged crops.',
        'Non-loanee farmers: Even without a Kisan Credit Card, you can insure your crop at a local CSC.',
      ],
      hi: [
        'कम खर्च: खरीफ में 2% और रबी में 1.5% प्रीमियम ही देना होता है, बाकी सरकार भरती है।',
        'ज़रूरी कागज़: आधार कार्ड, ताज़ा फसल दर्ज 7/12 और बैंक पासबुक।',
        'नुकसान पर: मौसम से खराबी के 72 घंटे के भीतर 14447 पर कॉल करें और खेत की फोटो लें।',
        'बिना कर्ज किसान: जिनके पास KCC नहीं है वे भी CSC केंद्र से अपनी फसल का बीमा करा सकते हैं।',
      ],
      mr: [
        'अल्प हप्ता: खरीप पिकांसाठी २% आणि रब्बीसाठी १.५% हप्ता भरावा लागतो, उर्वरित सरकार भरते.',
        'कागदपत्रे: आधार कार्ड, पीक पेरा असलेला ७/१२ उतारा आणि बँक पासबुक.',
        'नुकसान झाल्यास: ७२ तासांत १४४४७ वर संपर्क साधा आणि नुकसान झालेल्या पिकाचे फोटो घ्या.',
        'बिगर-कर्जदार शेतकरी: पीक कर्ज नसलेले शेतकरीही CSC केंद्रावर विमा काढू शकतात.',
      ],
    },
  },
];

export function generateFarmerReply(input: string, lang: Language): string[] {
  const q = input.toLowerCase();

  for (const qp of QUICK_PROMPTS) {
    if (
      q === qp.query[lang].toLowerCase() ||
      q === qp.label[lang].toLowerCase()
    ) {
      return qp.replyBullets[lang];
    }
  }

  if (
    q.includes('kisan') ||
    q.includes('किसान') ||
    q.includes('6000') ||
    q.includes('6,000') ||
    q.includes('samman')
  ) {
    return QUICK_PROMPTS[0].replyBullets[lang];
  }

  if (
    q.includes('ration') ||
    q.includes('राशन') ||
    q.includes('रेशन') ||
    q.includes('grain') ||
    q.includes('अनाज')
  ) {
    return QUICK_PROMPTS[1].replyBullets[lang];
  }

  if (
    q.includes('crop') ||
    q.includes('insurance') ||
    q.includes('fasal') ||
    q.includes('pmfby') ||
    q.includes('फसल') ||
    q.includes('बीमा') ||
    q.includes('पीक') ||
    q.includes('विमा')
  ) {
    return QUICK_PROMPTS[2].replyBullets[lang];
  }

  if (
    q.includes('awas') ||
    q.includes('house') ||
    q.includes('home') ||
    q.includes('आवास') ||
    q.includes('मकान') ||
    q.includes('घर')
  ) {
    if (lang === 'hi') {
      return [
        'पीएम आवास योजना – ग्रामीण में पक्का घर बनाने के लिए ₹1,20,000 (पहाड़ी क्षेत्र में ₹1,30,000) मिलते हैं।',
        'कागज़ात: आधार कार्ड, राशन कार्ड, बैंक पासबुक और आय प्रमाण पत्र।',
        'कहाँ पूछें: ग्राम पंचायत सचिव से आवास+ प्राथमिकता सूची में परिवार का नाम जांचें।',
        'अतिरिक्त मदद: मनरेगा से 90–95 दिन की मज़दूरी और शौचालय के लिए ₹12,000 भी मिलते हैं।',
      ];
    }
    if (lang === 'mr') {
      return [
        'पीएम आवास योजना – ग्रामीण अंतर्गत घरकुल बांधण्यासाठी ₹१,२०,००० (डोंगराळ भागात ₹१,३०,०००) मिळतात.',
        'कागदपत्रे: आधार कार्ड, रेशन कार्ड, बँक पासबुक आणि उत्पन्नाचा दाखला.',
        'कुठे विचारावे: ग्रामपंचायत ग्रामसेवकाकडे आवास+ यादीत नाव तपासून घ्या.',
        'अतिरिक्त मदत: मनरेगातून ९०–९५ दिवसांची मजुरी आणि शौचालयासाठी ₹१२,००० मिळतात.',
      ];
    }
    return [
      'PM Awas Yojana – Gramin provides ₹1,20,000 (₹1,30,000 in hilly blocks) in three installments for a pucca home.',
      'Papers to keep ready: Aadhaar Card, Ration Card, Income Certificate, and Bank Passbook.',
      'First step: Ask your Gram Panchayat Secretary to check your household name in the Awaas+ list.',
      'Added support: Includes 90–95 MGNREGA wage days plus ₹12,000 for a toilet.',
    ];
  }

  if (
    q.includes('ayushman') ||
    q.includes('health') ||
    q.includes('hospital') ||
    q.includes('medical') ||
    q.includes('आयुष्मान') ||
    q.includes('अस्पताल') ||
    q.includes('स्वास्थ्य') ||
    q.includes('आरोग्य') ||
    q.includes('रुग्णालय')
  ) {
    if (lang === 'hi') {
      return [
        'आयुष्मान भारत (PM-JAY) से पात्र परिवार को हर साल ₹5,00,000 तक का कैशलेस इलाज मिलता है।',
        'पात्रता: पात्र राशन कार्ड परिवार या 70 वर्ष से अधिक उम्र के सभी बुजुर्ग।',
        'कार्ड बनवाना: आधार और राशन कार्ड लेकर ग्राम पंचायत CSC या आशा दीदी के पास जाएं।',
        'इलाज के समय: अस्पताल के आयुष्मान मित्र काउंटर पर कार्ड दिखाकर भर्ती हों।',
      ];
    }
    if (lang === 'mr') {
      return [
        'आयुष्मान भारत योजनेतून पात्र कुटुंबाला दरवर्षी ₹५,००,००० पर्यंत मोफत रुग्णालय उपचार मिळतात.',
        'पात्रता: पात्र रेशन कार्ड कुटुंबे आणि ७० वर्षांवरील सर्व ज्येष्ठ नागरिक.',
        'कार्ड काढणे: आधार व रेशन कार्ड घेऊन ग्रामपंचायत CSC किंवा आशा ताईंकडे जा.',
        'उपचार वेळी: रुग्णालयात दाखल होताना आयुष्मान मित्र कक्षात कार्ड दाखवा.',
      ];
    }
    return [
      'Ayushman Bharat (PM-JAY) covers up to ₹5,00,000 per family every year at listed hospitals.',
      'Who is covered: Priority / Antyodaya Ration Card families and every senior aged 70 or older.',
      'How to get the card: Carry Aadhaar and Ration Card to your Gram Panchayat CSC or ASHA worker.',
      'At the hospital: Visit the Ayushman Mitra desk before admission for cashless approval.',
    ];
  }

  if (
    q.includes('7/12') ||
    q.includes('satbara') ||
    q.includes('land') ||
    q.includes('सातबारा') ||
    q.includes('७/१२') ||
    q.includes('जमीन') ||
    q.includes('ज़मीन') ||
    q.includes('खतौनी')
  ) {
    if (lang === 'hi') {
      return [
        '7/12 या खतौनी आपकी ज़मीन के मालिकाना हक और बोई गई फसल का सरकारी सबूत है।',
        'कहाँ मिलेगा: खसरा / गट नंबर लेकर ग्राम पंचायत CSC या पटवारी के पास जाएं।',
        'खर्च व समय: डिजिटल हस्ताक्षर वाली कॉपी उसी दिन ₹15–₹30 में निकल जाती है।',
        'काम की बात: पीएम-किसान और फसल बीमा दोनों में इसकी ताज़ा कॉपी लगती है।',
      ];
    }
    if (lang === 'mr') {
      return [
        '७/१२ उतारा हा तुमच्या जमिनीच्या मालकीचा आणि चालू पिकाचा अधिकृत पुरावा आहे.',
        'कुठे काढावा: गट नंबर घेऊन तलाठी कार्यालय किंवा आपले सरकार सेवा केंद्रात जा.',
        'खर्च व वेळ: डिजिटल स्वाक्षरीचा उतारा त्याच दिवशी ₹१५–₹३० मध्ये मिळतो.',
        'वापर: पीएम-किसान आणि पीक विमा दोन्ही योजनांसाठी अद्ययावत ७/१२ लागतो.',
      ];
    }
    return [
      'The 7/12 Extract (Satbara) shows your farm land ownership and the crop grown each season.',
      'Where to get it: Carry your Survey or Gat number to your Talathi desk or Gram Panchayat CSC.',
      'Time & fee: A digitally signed copy is printed the same day for ₹15–₹30.',
      'Tip: Verify your current season crop is entered before the insurance cut-off date.',
    ];
  }

  if (
    q.includes('pension') ||
    q.includes('senior') ||
    q.includes('woman') ||
    q.includes('women') ||
    q.includes('lakhpati') ||
    q.includes('didi') ||
    q.includes('पेंशन') ||
    q.includes('बुजुर्ग') ||
    q.includes('महिला') ||
    q.includes('पेन्शन') ||
    q.includes('ज्येष्ठ') ||
    q.includes('बचत गट')
  ) {
    if (lang === 'hi') {
      return [
        '60+ आयु के बुजुर्गों के लिए राष्ट्रीय वृद्धावस्था पेंशन में हर महीने ₹500–₹1,500 सीधे खाते में आते हैं।',
        'महिला समूह (SHG) से जुड़ी बहनें लखपति दीदी योजना में ₹5 लाख तक कम ब्याज ऋण व प्रशिक्षण पा सकती हैं।',
        'ज़रूरी कागज़: आधार कार्ड, आय प्रमाण पत्र, राशन कार्ड और बैंक पासबुक।',
        'संपर्क: ग्राम पंचायत कार्यालय या अपने गाँव की सखी दीदी (CRP) से बात करें।',
      ];
    }
    if (lang === 'mr') {
      return [
        '६० वर्षांवरील ज्येष्ठांसाठी राष्ट्रीय निवृत्तीवेतन योजनेत दरमहा ₹५००–₹१,५०० थेट खात्यात मिळतात.',
        'बचत गटातील महिलांना लखपती दीदी योजनेत ₹५ लाखांपर्यंत अल्प व्याज कर्ज व प्रशिक्षण मिळते.',
        'कागदपत्रे: आधार कार्ड, उत्पन्नाचा दाखला, रेशन कार्ड आणि बँक पासबुक.',
        'मदत: ग्रामपंचायत कार्यालय किंवा गावातील सखी ताईंशी संपर्क साधा.',
      ];
    }
    return [
      'Seniors aged 60+ from low-income households receive ₹500–₹1,500 every month under Old Age Pension.',
      'Rural women in Self-Help Groups can apply for up to ₹5 Lakh low-interest loans and training via Lakhpati Didi.',
      'Papers needed: Aadhaar Card, Income Certificate, Ration Card, and Bank Passbook.',
      'Where to start: Visit your Gram Panchayat desk or talk to your village SHG coordinator.',
    ];
  }

  if (lang === 'hi') {
    return [
      'आप किस विषय में मदद चाहते हैं? आप सीधे इनमें से कोई शब्द लिख सकते हैं:',
      'खेती सहायता: "पीएम-किसान" या "फसल बीमा" पूछें।',
      'घर व इलाज: "आवास योजना" या "आयुष्मान कार्ड" लिखें।',
      'दस्तावेज़: ऊपर दिए फ़ोल्डर में किसी भी कागज़ के "कैसे बनवाएं (3 कदम)" को खोलकर देखें।',
    ];
  }
  if (lang === 'mr') {
    return [
      'तुम्हाला कोणत्या विषयावर मदत हवी आहे? खालीलपैकी शब्द टाइप करू शकता:',
      'शेती मदत: "पीएम-किसान" किंवा "पीक विमा" विचारा.',
      'घरकुल व आरोग्य: "घरकुल योजना" किंवा "आयुष्मान कार्ड" लिहा.',
      'कागदपत्रे: वरील दप्तरात कोणत्याही कागदपत्रावर "कसे काढावे (3 टप्पे)" पहा.',
    ];
  }
  return [
    'Tell me which scheme or document you want to check. For example:',
    'Farming: Type "PM-KISAN" or "Crop Insurance".',
    'Home & Healthcare: Type "PM Awas" or "Ayushman Card".',
    'Papers: Type "7/12 Satbara", "Income Certificate", or "Ration Card".',
  ];
}
