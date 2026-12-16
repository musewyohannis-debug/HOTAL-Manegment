import type {
  AiSettings,
  BrandingSettings,
  DishBundle,
  DishSuggestionsSettings,
  HotelInfoSettings,
  MediaSettings,
} from '../types';
import { createSampleSvgDataUri } from './samplePlaceholders';

/**
 * Default settings used ONLY when Firestore documents are absent/empty.
 * Never auto-written to Firestore.
 */
export const DEFAULT_BRANDING: BrandingSettings = {
  hotelName: {
    en: 'Mesob Grand Hotel',
    am: 'መሶብ ግራንድ ሆቴል',
    om: 'Hoteela Guddicha Masoob',
  },
  tagline: {
    en: 'Seasonal Kitchen & Wellness Dining',
    am: 'ወቅታዊ ወጥ ቤት እና ጤናማ ምግብ',
    om: 'Nyaata Wayitii fi Fayyaa',
  },
  welcomeMessage: {
    en: 'Explore every dish in detail—ingredients, nutritional balance, and mindful dining notes.',
    am: 'እያንዳንዱን ምግብ በዝርዝር ይመልከቱ—ንጥረ ነገሮች፣ የአመጋገብ ሚዛን እና የጤና ማስታወሻዎች።',
    om: 'Nyaata hunda balʼinaan ilaalaa—qabiyyee, madaallii nyaataa fi gorsa fayyaa.',
  },
  logoUrl: createSampleSvgDataUri('MGH', 'Mesob Grand Hotel', '#2A2118', '#16110C', '#D99B43'),
  welcomeBackgroundUrl: '',
  regularVisitThreshold: 3,
  showGuestAuth: true,
  defaultCurrency: 'ETB',
};

export const DEFAULT_HOTEL_INFO: HotelInfoSettings = {
  showOnCustomerSite: false,
  address: { en: '', am: '', om: '' },
  phone: '',
  email: '',
  website: '',
  openingHours: { en: '', am: '', om: '' },
  googleMapsUrl: '',
  socialLinks: {
    facebook: '',
    instagram: '',
    tiktok: '',
    telegram: '',
    whatsapp: '',
  },
  customLinks: [],
  footerText: { en: '', am: '', om: '' },
  gallery: [],
};

export const DEFAULT_MEDIA: MediaSettings = {
  choiceIngredientsImageUrl: createSampleSvgDataUri(
    'Ingredients',
    'Farm & Spice Origins',
    '#2B261E',
    '#18140F',
    '#C89143'
  ),
  choiceBenefitsImageUrl: createSampleSvgDataUri(
    'Nutrition & Benefits',
    'Vitality & Guidance',
    '#1F2922',
    '#121713',
    '#6BA376'
  ),
};

export const DEFAULT_AI_SETTINGS: AiSettings = {
  enabled: true,
  assistantName: {
    en: 'Dining Concierge',
    am: 'የምግብ አማካሪ',
    om: 'Gorsaa Nyaataa',
  },
  greeting: {
    en: 'Ask me about ingredients, allergies, or nutrition for any dish.',
    am: 'ስለ ማንኛውም ምግብ ንጥረ ነገሮች፣ አለርጂዎች ወይም አመጋገብ ይጠይቁኝ።',
    om: 'Waaʼee qabiyyee, alarjii ykn faayidaa nyaata kamiiyyuu na gaafadhaa.',
  },
  extraInstructions: '',
  allowVoiceInput: true,
  allowSpokenReplies: true,
  defaultLanguage: 'en',
  maxMessageLength: 600,
};

export const DEFAULT_DISH_SUGGESTIONS: DishSuggestionsSettings = {
  healthAspects: [
    { en: 'Heart health', am: 'የልብ ጤና', om: 'Fayyaa onnee' },
    { en: 'Digestion', am: 'የምግብ መፈጨት', om: 'Bullaaʼinsa nyaataa' },
    { en: 'Energy', am: 'ኃይል', om: 'Humna' },
    { en: 'Immunity', am: 'የበሽታ መከላከያ', om: 'Dandeettii ittisa dhukkubaa' },
    { en: 'Bone strength', am: 'የአጥንት ጥንካሬ', om: 'Cimina lafee' },
    { en: 'Skin', am: 'የቆዳ ጤና', om: 'Fayyaa gogaa' },
    { en: 'Weight management', am: 'የክብደት ቁጥጥር', om: 'Toʼannoo ulfaatinaa' },
  ],
  avoidConditions: [
    { en: 'Diabetes', am: 'የስኳር ህመም', om: 'Dhukkuba sukkaaraa' },
    { en: 'High blood pressure', am: 'ከፍተኛ የደም ግፊት', om: 'Dhiibbaa dhiigaa olʼaanaa' },
    { en: 'Kidney disease', am: 'የኩላሊት ህመም', om: 'Dhukkuba kalee' },
    { en: 'Gluten intolerance', am: 'የግሉተን አለመስማማት', om: 'Guluuteenii wajjin wal dhabuu' },
    { en: 'Lactose intolerance', am: 'የላክቶስ አለመስማማት', om: 'Laaktoosii wajjin wal dhabuu' },
    { en: 'Pregnancy', am: 'እርግዝና', om: 'Ulfa' },
    { en: 'Nut allergy', am: 'የለውዝ አለርጂ', om: 'Alarjii loozii' },
  ],
};

const NOW = 1765190000000;

/**
 * Read-only local fallback sample dishes used ONLY when the Firestore `dishes`
 * collection is empty. Never persisted to Firestore automatically.
 */
export const SAMPLE_DISH_BUNDLES: DishBundle[] = [
  {
    dish: {
      id: 'sample-berbere-salmon',
      name: {
        en: 'Berbere-Crusted Nile Perch & Teff Pilaf',
        am: 'በበርበሬ የተጠበሰ የዓባይ ዓሣ ከጤፍ ሩዝ ጋር',
        om: 'Qurxummii Naayilii Barbareen Qophaaʼee fi Xaaffii',
      },
      description: {
        en: 'Wild-caught Nile perch seared with mild highland berbere, served over toasted ivory teff, wilted kale, and citrus herb oil.',
        am: 'በቀላል የደጋ በርበሬ የተጠበሰ ትኩስ የዓባይ ዓሣ ከነጭ ጤፍ፣ ከጎመን እና ከሎሚ ቅጠል ዘይት ጋር።',
        om: 'Qurxummii Naayilii barbaree laafaadhaan waadame, xaaffii adii, raafuu fi zayita loomii waliin dhihaate.',
      },
      photoUrl: createSampleSvgDataUri(
        'Nile Perch & Teff',
        'Highland Spice Sear',
        '#3A2419',
        '#1D120C',
        '#D99B43'
      ),
      available: true,
      order: 1,
      createdAt: NOW,
      updatedAt: NOW,
      nutrition: {
        calories: 480,
        protein: 38,
        carbs: 42,
        fat: 16,
        fiber: 7,
        servingSize: {
          en: '1 plated portion (360 g)',
          am: '1 መደበኛ ሰሐን (360 ግ)',
          om: 'Saaxinii 1 (360 g)',
        },
      },
      benefitsSummary: {
        en: 'Rich in lean marine protein, omega-3 fatty acids, iron-dense teff, and antioxidant spices.',
        am: 'በቀጭን ፕሮቲን፣ በኦሜጋ-3፣ በብረት የበለጸገ ጤፍ እና በፀረ-ኦክሲዳንት ቅመሞች የበለጸገ።',
        om: 'Pirootiinii qulqulluu, oomeegaa-3, xaaffii ayiranii qabuu fi miʼeessituu fayyaa qabuun badhaadhaa dha.',
      },
      benefitsPhotoUrl: createSampleSvgDataUri(
        'Omega & Iron Rich',
        'Balanced Protein Plate',
        '#253027',
        '#131814',
        '#6BA376'
      ),
    },
    ingredients: [
      {
        id: 'ing-1',
        name: { en: 'Nile Perch Fillet', am: 'የዓባይ ዓሣ ሥጋ', om: 'Foon Qurxummii Naayilii' },
        description: {
          en: 'Sustainably sourced white freshwater fillet, boneless and skin-seared.',
          am: 'አጥንት የሌለው ትኩስ ነጭ የውሃ ዓሣ ሥጋ።',
          om: 'Foon qurxummii bishaan qulqulluu lafee hin qabne.',
        },
        photoUrl: createSampleSvgDataUri('Nile Perch', 'Freshwater Fillet', '#2B3238', '#15191C', '#8FB4C9'),
        order: 1,
      },
      {
        id: 'ing-2',
        name: { en: 'Ivory Teff Grain', am: 'ነጭ ጤፍ', om: 'Xaaffii Adii' },
        description: {
          en: 'Whole ancient Ethiopian grain toasted gently in vegetable broth.',
          am: 'በአትክልት መረቅ የተቀቀለ ጥንታዊ ነጭ ጤፍ።',
          om: 'Midhaan xaaffii adii dhangaa kuduraa keessatti bilchaate.',
        },
        photoUrl: createSampleSvgDataUri('Ivory Teff', 'Ancient Whole Grain', '#3B3429', '#1D1913', '#E0C79A'),
        order: 2,
      },
      {
        id: 'ing-3',
        name: { en: 'Highland Berbere', am: 'የደጋ በርበሬ', om: 'Barbaree Baddaa' },
        description: {
          en: 'Sun-dried chili blend with korarima, fenugreek, and ginger.',
          am: 'በኮረሪማ፣ አብሽ እና ዝንጅብል የተቀመመ በርበሬ።',
          om: 'Barbaree koroorimaa, abishii fi jinjibilaan qophaaʼe.',
        },
        photoUrl: createSampleSvgDataUri('Berbere Spice', 'Sun-Dried Blend', '#471F1A', '#220E0B', '#D96B43'),
        order: 3,
      },
    ],
    healthAspects: [
      {
        id: 'ha-1',
        aspect: { en: 'Heart Health', am: 'የልብ ጤና', om: 'Fayyaa Onnee' },
        level: 5,
        explanation: {
          en: 'High omega-3 fatty acids and low saturated fat support cardiovascular wellness.',
          am: 'ከፍተኛ ኦሜጋ-3 እና ዝቅተኛ የሳቹሬትድ ስብ የልብ ጤናን ይደግፋል።',
          om: 'Oomeegaa-3 olʼaanaa fi coomni gadi aanaan fayyaa onnee tumsaa.',
        },
        photoUrl: createSampleSvgDataUri('Heart Health', 'Omega-3 Support', '#382024', '#1B0F11', '#D9727D'),
        order: 1,
      },
      {
        id: 'ha-2',
        aspect: { en: 'Sustained Energy', am: 'ዘላቂ ኃይል', om: 'Humna Yeroo Dheeraa' },
        level: 4,
        explanation: {
          en: 'Complex carbohydrates from whole teff release glucose steadily.',
          am: 'ከጤፍ የሚገኘው ውስብስብ ካርቦሃይድሬት የማያቋርጥ ኃይል ይሰጣል።',
          om: 'Kaarboohaayidireetiin xaaffii humna suuta suutaan gadi lakkisa.',
        },
        photoUrl: createSampleSvgDataUri('Sustained Energy', 'Whole-Grain Release', '#332A1B', '#18140C', '#D99B43'),
        order: 2,
      },
    ],
    avoidWith: [
      {
        id: 'aw-1',
        condition: { en: 'Fish Allergy', am: 'የዓሣ አለርጂ', om: 'Alarjii Qurxummii' },
        reason: {
          en: 'Contains freshwater finfish (Nile perch).',
          am: 'የዓባይ ዓሣን ይዟል።',
          om: 'Qurxummii Naayilii of keessaa qaba.',
        },
        photoUrl: createSampleSvgDataUri('Fish Allergen', 'Finfish Caution', '#3B231D', '#1E110E', '#E07A5F'),
        order: 1,
      },
      {
        id: 'aw-2',
        condition: { en: 'Acid Reflux / Gastritis', am: 'የጨጓራ አሲድ / ቁስለት', om: 'Dhukkuba Garaachaa' },
        reason: {
          en: 'Mild berbere chili seasoning may irritate sensitive stomachs.',
          am: 'ቀላል በርበሬ ስሜታዊ ጨጓራን ሊያስቆጣ ይችላል።',
          om: 'Barbareen xiqqoon garaacha miira qabu jeequu dandaʼa.',
        },
        photoUrl: createSampleSvgDataUri('Spice Sensitivity', 'Mild Chili Note', '#38281D', '#1A130D', '#E09F5A'),
        order: 2,
      },
    ],
  },
  {
    dish: {
      id: 'sample-shiro-bowl',
      name: {
        en: 'Roasted Chickpea Shiro & Herb Flatbread',
        am: 'የተጠበሰ ሽምብራ ሽሮ ከቅጠላ ቅጠል ቂጣ ጋር',
        om: 'Shiroo Shumburaa fi Maxinoo Baalaa',
      },
      description: {
        en: 'Velvety roasted chickpea stew simmered with caramelized shallots, garlic, and rosemary, paired with warm whole-grain flatbread.',
        am: 'በቀይ ሽንኩርት፣ በነጭ ሽንኩርት እና በሮዝመሪ የበሰለ ለስላሳ ሽሮ ከትኩስ የሙሉ እህል ቂጣ ጋር።',
        om: 'Shiroo shumburaa shunkurtii, qullubbii adii fi roozmarii waliin bilchaate maxinoo midhaan guutuu waliin.',
      },
      photoUrl: createSampleSvgDataUri(
        'Chickpea Shiro',
        'Plant-Based Comfort',
        '#3D291A',
        '#1D130B',
        '#D99B43'
      ),
      available: true,
      order: 2,
      createdAt: NOW,
      updatedAt: NOW,
      nutrition: {
        calories: 410,
        protein: 19,
        carbs: 54,
        fat: 12,
        fiber: 13,
        servingSize: {
          en: '1 clay bowl + 2 flatbread pieces (340 g)',
          am: '1 ሸክላ ጎድጓዳ + 2 ቁራጭ ቂጣ (340 ግ)',
          om: 'Qodaa suphee 1 + maxinoo 2 (340 g)',
        },
      },
      benefitsSummary: {
        en: 'High dietary fiber and plant protein supporting gut health and cholesterol balance.',
        am: 'ለአንጀት ጤና እና ለኮሌስትሮል ሚዛን የሚረዳ ከፍተኛ ፋይበር እና የእፅዋት ፕሮቲን።',
        om: 'Faayibarii fi pirootiinii biqilootaa fayyaa garaachaa fi madaallii koolestrooliif gargaaru qaba.',
      },
      benefitsPhotoUrl: createSampleSvgDataUri(
        'Plant Fiber & Protein',
        'Gut & Metabolic Care',
        '#243025',
        '#121812',
        '#6BA376'
      ),
    },
    ingredients: [
      {
        id: 'ing-1',
        name: { en: 'Roasted Chickpea Flour', am: 'የተቆላ ሽምብራ ዱቄት', om: 'Daakuu Shumburaa Akaawame' },
        description: {
          en: 'Stone-milled chickpeas lightly spiced with cumin and coriander.',
          am: 'በከሙን እና በድምብላል የተፈጨ የተቆላ ሽምብራ።',
          om: 'Shumburaa akaawamee kamunii fi dimbilaalaan daakame.',
        },
        photoUrl: createSampleSvgDataUri('Chickpea Flour', 'Stone-Milled', '#3D3121', '#1D170E', '#D4A857'),
        order: 1,
      },
      {
        id: 'ing-2',
        name: { en: 'Caramelized Shallots & Garlic', am: 'ቀይ ሽንኩርት እና ነጭ ሽንኩርት', om: 'Shunkurtii fi Qullubbii Adii' },
        description: {
          en: 'Slow-braised aromatics forming the rich base of the stew.',
          am: 'ለረጅም ጊዜ የተቁላሉ መዓዛ ያላቸው ሽንኩርቶች።',
          om: 'Urgooftuu suuta bilchaatanii dhandhama kennan.',
        },
        photoUrl: createSampleSvgDataUri('Aromatics', 'Shallots & Garlic', '#332429', '#191114', '#C98FA2'),
        order: 2,
      },
    ],
    healthAspects: [
      {
        id: 'ha-1',
        aspect: { en: 'Digestive Fiber', am: 'የምግብ መፈጨት ፋይበር', om: 'Faayibarii Bullaaʼinsa Nyaataa' },
        level: 5,
        explanation: {
          en: '13g of soluble and insoluble fiber per serving promotes healthy digestion.',
          am: 'በአንድ ሰሐን 13 ግራም ፋይበር ጤናማ የምግብ መፈጨትን ያበረታታል።',
          om: 'Faayibariin giraama 13 bullaaʼinsa nyaataa fayyaa qabeessa deeggara.',
        },
        photoUrl: createSampleSvgDataUri('Gut Balance', '13g Dietary Fiber', '#233326', '#101812', '#6BA376'),
        order: 1,
      },
    ],
    avoidWith: [
      {
        id: 'aw-1',
        condition: { en: 'Legume / Fava Sensitivity', am: 'የጥራጥሬ / ባቄላ አለርጂ', om: 'Alarjii Midhaanii (Legume)' },
        reason: {
          en: 'Prepared primarily from chickpeas; flatbread also contains wheat gluten.',
          am: 'ዋናው ንጥረ ነገር ሽምብራ ሲሆን ቂጣውም ስንዴ ግሉተን ይዟል።',
          om: 'Irra caalaan shumburaa irraa hojjetame; maxinoon qamadii qaba.',
        },
        photoUrl: createSampleSvgDataUri('Legume & Gluten', 'Allergen Notice', '#38281E', '#1C130E', '#D99B43'),
        order: 1,
      },
    ],
  },
  {
    dish: {
      id: 'sample-avocado-quinoa',
      name: {
        en: 'Rift Valley Avocado & Roasted Beet Salad',
        am: 'የስምጥ ሸለቆ አቮካዶ እና የተጠበሰ ቀይ ስር ሰላጣ',
        om: 'Salaata Avokaadoo fi Hundee Diimaa',
      },
      description: {
        en: 'Creamy avocado, honey-roasted red beets, baby spinach, toasted pumpkin seeds, and nigella-lemon dressing.',
        am: 'ለስላሳ አቮካዶ፣ በማር የተጠበሰ ቀይ ስር፣ ስፒናች፣ የዱባ ፍሬ እና የጥቁር አዝሙድ ሎሚ መረቅ።',
        om: 'Avokaadoo lallaafaa, hundee diimaa dammaan waadame, ispiinaachii, ija dabaaqulaa fi miʼeessaa loomii.',
      },
      photoUrl: createSampleSvgDataUri(
        'Avocado & Beet Salad',
        'Rift Valley Greens',
        '#223023',
        '#101711',
        '#78B884'
      ),
      available: true,
      order: 3,
      createdAt: NOW,
      updatedAt: NOW,
      nutrition: {
        calories: 360,
        protein: 11,
        carbs: 28,
        fat: 24,
        fiber: 10,
        servingSize: {
          en: '1 generous bowl (310 g)',
          am: '1 ትልቅ ሰሐን (310 ግ)',
          om: 'Saaxinii guddaa 1 (310 g)',
        },
      },
      benefitsSummary: {
        en: 'Packed with heart-healthy monounsaturated fats, natural nitrates, folate, and magnesium.',
        am: 'ለልብ ጤናማ በሆኑ ቅባቶች፣ ተፈጥሯዊ ናይትሬት፣ ፎሌት እና ማግኒዥየም የተሞላ።',
        om: 'Cooma fayyaa onneef gaarii taʼe, fooleetii fi maagniziyamii qaba.',
      },
      benefitsPhotoUrl: createSampleSvgDataUri(
        'Antioxidant Greens',
        'Micronutrient Boost',
        '#263529',
        '#121A14',
        '#78B884'
      ),
    },
    ingredients: [
      {
        id: 'ing-1',
        name: { en: 'Rift Valley Hass Avocado', am: 'የስምጥ ሸለቆ አቮካዶ', om: 'Avokaadoo Sulula Qiinxamaa' },
        description: {
          en: 'Tree-ripened local avocados sliced fresh to order.',
          am: 'በዛፍ ላይ የበሰለ ትኩስ የአገር ውስጥ አቮካዶ።',
          om: 'Avokaadoo naannoo muka irratti bilchaate.',
        },
        photoUrl: createSampleSvgDataUri('Avocado', 'Healthy Fats', '#263822', '#121C10', '#84C46E'),
        order: 1,
      },
      {
        id: 'ing-2',
        name: { en: 'Roasted Red Beets', am: 'የተጠበሰ ቀይ ስር', om: 'Hundee Diimaa Waadame' },
        description: {
          en: 'Oven-roasted ruby beets glazed lightly with wild blossom honey.',
          am: 'በዱር አበባ ማር በቀላሉ የተጠበሰ ቀይ ስር።',
          om: 'Hundee diimaa damma daraaraa bosonaatiin waadame.',
        },
        photoUrl: createSampleSvgDataUri('Red Beets', 'Honey Roasted', '#3F1D29', '#1F0E14', '#D46A8E'),
        order: 2,
      },
    ],
    healthAspects: [
      {
        id: 'ha-1',
        aspect: { en: 'Circulation & Blood Pressure', am: 'የደም ዝውውር እና ግፊት', om: 'Daddabarsa Dhiigaa' },
        level: 5,
        explanation: {
          en: 'Natural beet nitrates and potassium-rich avocado support healthy vascular tone.',
          am: 'ተፈጥሯዊ የቀይ ስር ናይትሬት እና ፖታሲየም ጤናማ የደም ዝውውርን ይደግፋሉ።',
          om: 'Naayitireetiin hundee diimaa fi pootaasiyamiin avokaadoo dhiibbaa dhiigaa madaalu.',
        },
        photoUrl: createSampleSvgDataUri('Vascular Flow', 'Potassium & Nitrates', '#361F26', '#1B0F13', '#D9728C'),
        order: 1,
      },
    ],
    avoidWith: [
      {
        id: 'aw-1',
        condition: { en: 'Oxalate Kidney Stones', am: 'የኩላሊት ጠጠር (ኦክሳሌት)', om: 'Dhagaa Kalee (Oxalate)' },
        reason: {
          en: 'Red beets and baby spinach are naturally high in dietary oxalates.',
          am: 'ቀይ ስር እና ስፒናች በተፈጥሮ ከፍተኛ ኦክሳሌት አላቸው።',
          om: 'Hundeen diimaa fi ispiinaachiin oksaaleetii olʼaanaa qabu.',
        },
        photoUrl: createSampleSvgDataUri('Oxalate Notice', 'Kidney Stone Caution', '#382B1E', '#1A140E', '#D99B43'),
        order: 1,
      },
    ],
  },
  {
    dish: {
      id: 'sample-cardamom-rice-pudding',
      name: {
        en: 'Spiced Cardamom & Date Millet Pudding',
        am: 'በሄል እና በቴምር የተቀመመ የዳጉሳ ፑዲንግ',
        om: 'Pudiingii Daguusaa Heelaa fi Timiraan',
      },
      description: {
        en: 'Warm slow-simmered millet and oat milk pudding infused with green cardamom, chopped Medjool dates, and toasted pistachios.',
        am: 'በአረንጓዴ ሄል፣ በተከተፈ ቴምር እና በፒስታቺዮ ለውዝ የበሰለ የዳጉሳ እና የአጃ ወተት ፑዲንግ።',
        om: 'Pudiingii daguusaa fi aannan ajaa heela magariisa, timiraa fi loozii waliin bilchaate.',
      },
      photoUrl: createSampleSvgDataUri(
        'Cardamom Pudding',
        'Warm Spiced Dessert',
        '#362B20',
        '#1A140F',
        '#E0B060'
      ),
      available: true,
      order: 4,
      createdAt: NOW,
      updatedAt: NOW,
      nutrition: {
        calories: 295,
        protein: 8,
        carbs: 46,
        fat: 9,
        fiber: 5,
        servingSize: {
          en: '1 warm ramekin (210 g)',
          am: '1 ኩባያ (210 ግ)',
          om: 'Kubbaayaa 1 (210 g)',
        },
      },
      benefitsSummary: {
        en: 'Naturally sweetened with whole dates; soothing cardamom aids post-meal digestion.',
        am: 'በተፈጥሯዊ ቴምር የጣፈጠ፤ ሄል ከምግብ በኋላ ለመፈጨት ይረዳል።',
        om: 'Miʼaawina uumamaa timiraan qophaaʼe; heelli bullaaʼinsa nyaataa gargaara.',
      },
      benefitsPhotoUrl: createSampleSvgDataUri(
        'Gentle Digestion',
        'Whole-Fruit Sweetness',
        '#2E2920',
        '#17140F',
        '#D9B266'
      ),
    },
    ingredients: [
      {
        id: 'ing-1',
        name: { en: 'Finger Millet & Oat Milk', am: 'ዳጉሳ እና የአጃ ወተት', om: 'Daguusaa fi Aannan Ajaa' },
        description: {
          en: 'Calcium-rich whole millet gently cooked in dairy-free oat milk.',
          am: 'በካልሲየም የበለጸገ ዳጉሳ በአጃ ወተት የበሰለ።',
          om: 'Daguusaa kaalsiyamii qabu aannan ajaa keessatti bilchaate.',
        },
        photoUrl: createSampleSvgDataUri('Millet & Oat', 'Dairy-Free Base', '#3B3429', '#1D1913', '#E3CA96'),
        order: 1,
      },
      {
        id: 'ing-2',
        name: { en: 'Dates & Green Cardamom', am: 'ቴምር እና አረንጓዴ ሄል', om: 'Timiraa fi Heela Magariisa' },
        description: {
          en: 'Mineral-rich dates paired with freshly crushed cardamom pods.',
          am: 'በማዕድናት የበለጸገ ቴምር እና ትኩስ የተፈጨ ሄል።',
          om: 'Timiraa albuudaan badhaadhee fi heela haaraa tumame.',
        },
        photoUrl: createSampleSvgDataUri('Dates & Cardamom', 'Natural Aroma', '#382519', '#1B110B', '#C9884B'),
        order: 2,
      },
    ],
    healthAspects: [
      {
        id: 'ha-1',
        aspect: { en: 'Bone & Mineral Support', am: 'የአጥንት እና ማዕድን ድጋፍ', om: 'Fayyaa Lafee fi Albuudaa' },
        level: 4,
        explanation: {
          en: 'Finger millet provides plant calcium and potassium without dairy.',
          am: 'ዳጉሳ ያለ ወተት ተፈጥሯዊ ካልሲየም እና ፖታሲየም ይሰጣል።',
          om: 'Daguusaan aannan malee kaalsiyamii fi pootaasiyamii uumamaa kenna.',
        },
        photoUrl: createSampleSvgDataUri('Calcium Rich', 'Dairy-Free Minerals', '#2D3028', '#161814', '#9CB884'),
        order: 1,
      },
    ],
    avoidWith: [
      {
        id: 'aw-1',
        condition: { en: 'Tree Nut Allergy', am: 'የለውዝ አለርጂ', om: 'Alarjii Loozii' },
        reason: {
          en: 'Garnished with toasted pistachios (can be omitted upon request).',
          am: 'በፒስታቺዮ ለውዝ ያጌጠ ነው (በጥያቄ ሊቀር ይችላል)።',
          om: 'Loozii pistaachiyootiin miidhagfame (gaaffiidhaan hambifamuu dandaʼa).',
        },
        photoUrl: createSampleSvgDataUri('Tree Nut Notice', 'Pistachio Garnish', '#3B281B', '#1D140D', '#E08E45'),
        order: 1,
      },
      {
        id: 'aw-2',
        condition: { en: 'Strict Low-Sugar / Diabetes', am: 'የስኳር ህመም', om: 'Dhukkuba Sukkaaraa' },
        reason: {
          en: 'Contains natural concentrated sugars from dates (46g carbs per serving).',
          am: 'ከቴምር የሚገኝ ተፈጥሯዊ ስኳር አለው።',
          om: 'Sukkaara uumamaa timiraa keessaa baayʼee qaba.',
        },
        photoUrl: createSampleSvgDataUri('Glycemic Note', 'Date Carbohydrates', '#3A2320', '#1D110F', '#D96B5F'),
        order: 2,
      },
    ],
  },
];
