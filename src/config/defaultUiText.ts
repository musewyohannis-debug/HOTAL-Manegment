import type { L, UiTextMap } from '../types';

/**
 * Default UI text dictionary.
 * Every customer-facing label, heading, button, placeholder, and disclaimer
 * lives here and can be overridden from Firestore (`settings/uiText`) via the
 * Admin Dashboard in Part 7.
 */
export const defaultUiText: UiTextMap = {
  // Language names
  'lang.en': { en: 'English', am: 'English', om: 'English' },
  'lang.am': { en: 'አማርኛ', am: 'አማርኛ', om: 'አማርኛ' },
  'lang.om': { en: 'Afaan Oromoo', am: 'Afaan Oromoo', om: 'Afaan Oromoo' },
  'lang.switcherAria': { en: 'Language', am: 'ቋንቋ', om: 'Afaan' },

  // Theme toggle
  'theme.light': { en: 'Light', am: 'ብርሃን', om: 'Ifa' },
  'theme.dark': { en: 'Night', am: 'ምሽት', om: 'Halkan' },
  'theme.toggleAria': {
    en: 'Switch color theme',
    am: 'የቀለም ገጽታ ቀይር',
    om: 'Bifa fuulaa jijjiiri',
  },

  // Welcome screen (Part 1)
  'welcome.title': { en: 'Welcome', am: 'እንኳን ደህና መጡ', om: 'Baga Nagaan Dhuftan' },
  'welcome.start': { en: 'View Menu', am: 'ምናሌውን ይመልከቱ', om: 'Menu Ilaalaa' },
  'welcome.login': { en: 'Log In', am: 'ግባ', om: 'Seeni' },
  'welcome.signup': { en: 'Sign Up', am: 'ተመዝገብ', om: 'Galmaaʼi' },
  'welcome.logout': { en: 'Log Out', am: 'ውጣ', om: 'Baʼi' },
  'welcome.optionalLoginHint': {
    en: 'Optional: log in to be recognized as a regular guest',
    am: 'አማራጭ፡ እንደ መደበኛ እንግዳ ለመታወቅ ይግቡ',
    om: 'Filannoo: akka keessummaa yeroo hundaatti beekamuuf seenaa',
  },
  'welcome.welcomeBack': {
    en: 'Welcome back, {name}',
    am: 'እንኳን ደህና ተመለሱ፣ {name}',
    om: 'Baga nagaan deebite, {name}',
  },
  'welcome.welcomeBackRegular': {
    en: 'Welcome back, {name} — wonderful to welcome our regular guest again',
    am: 'እንኳን ደህና ተመለሱ፣ {name} — መደበኛ እንግዳችንን በድጋሚ በመቀበላችን ደስ ብሎናል',
    om: 'Baga nagaan deebite, {name} — keessummaa keenya yeroo hundaa deebinee simachuu keenyatti gammadneerra',
  },
  'welcome.regularBadge': {
    en: 'Regular Guest',
    am: 'መደበኛ እንግዳ',
    om: 'Keessummaa Yeroo Hundaa',
  },
  'welcome.guestFallbackName': {
    en: 'Guest',
    am: 'እንግዳ',
    om: 'Keessummaa',
  },
  'welcome.connectionNotice': {
    en: 'Live sync unavailable right now; showing default branding.',
    am: 'ቀጥታ ግንኙነት አሁን አልተገኘም፤ ነባሪ መረጃ እየታየ ነው።',
    om: 'Walqunnamtiin yeroo ammaa hin argamne; odeeffannoo durtii agarsiisaa jira.',
  },

  // Auth modal (Part 1)
  'auth.loginTitle': {
    en: 'Guest Log In',
    am: 'የእንግዳ መግቢያ',
    om: 'Seensa Keessummaa',
  },
  'auth.signupTitle': {
    en: 'Create Guest Account',
    am: 'የእንግዳ መለያ ይፍጠሩ',
    om: 'Herrega Keessummaa Uumi',
  },
  'auth.loginSubtitle': {
    en: 'Sign in so we can recognize your visits.',
    am: 'ጉብኝቶችዎን እንድናውቅ ይግቡ።',
    om: 'Daawwannaa keessan akka beeknuuf seenaa.',
  },
  'auth.signupSubtitle': {
    en: 'Optional sign-up to be recognized as a regular guest.',
    am: 'እንደ መደበኛ እንግዳ ለመታወቅ አማራጭ ምዝገባ።',
    om: 'Akka keessummaa yeroo hundaatti beekamuuf galmee filannoo.',
  },
  'auth.nameLabel': {
    en: 'Your Name',
    am: 'ስምዎ',
    om: 'Maqaa Keessan',
  },
  'auth.namePlaceholder': {
    en: 'e.g. Abebe Bikila',
    am: 'ለምሳሌ፡ አበበ ቢቂላ',
    om: 'Fkn: Abebe Bikila',
  },
  'auth.emailLabel': {
    en: 'Email Address',
    am: 'ኢሜይል አድራሻ',
    om: 'Teessoo Iimeelii',
  },
  'auth.emailPlaceholder': {
    en: 'guest@example.com',
    am: 'guest@example.com',
    om: 'guest@example.com',
  },
  'auth.passwordLabel': {
    en: 'Password',
    am: 'የይለፍ ቃል',
    om: 'Jecha Darbii',
  },
  'auth.passwordPlaceholder': {
    en: 'At least 6 characters',
    am: 'ቢያንስ 6 ቁምፊዎች',
    om: 'Yoo xiqqaate arfii 6',
  },
  'auth.submitLogin': {
    en: 'Log In',
    am: 'ግባ',
    om: 'Seeni',
  },
  'auth.submitSignup': {
    en: 'Sign Up',
    am: 'ተመዝገብ',
    om: 'Galmaaʼi',
  },
  'auth.submitting': {
    en: 'Please wait...',
    am: 'እባክዎ ይጠብቁ...',
    om: 'Mee eegaa...',
  },
  'auth.continueWithGoogle': {
    en: 'Continue with Google',
    am: 'በGoogle ይቀጥሉ',
    om: 'Google waliin itti fufi',
  },
  'auth.or': {
    en: 'or',
    am: 'ወይም',
    om: 'ykn',
  },
  'auth.switchToSignup': {
    en: 'New here? Sign Up',
    am: 'አዲስ ነዎት? ይመዝገቡ',
    om: 'Haaraa dhaa? Galmaaʼi',
  },
  'auth.switchToLogin': {
    en: 'Already registered? Log In',
    am: 'አስቀድመው ተመዝግበዋል? ይግቡ',
    om: 'Duraan galmooftaniittuu? Seeni',
  },
  'auth.closeAria': {
    en: 'Close sign-in dialog',
    am: 'መግቢያ መስኮቱን ዝጋ',
    om: 'Sanduuqa seensaa cufi',
  },
  'auth.errorNameRequired': {
    en: 'Please enter your name.',
    am: 'እባክዎ ስምዎን ያስገቡ።',
    om: 'Mee maqaa keessan galchaa.',
  },
  'auth.errorInvalidEmail': {
    en: 'Please enter a valid email address.',
    am: 'እባክዎ ትክክለኛ የኢሜይል አድራሻ ያስገቡ።',
    om: 'Mee teessoo iimeelii sirrii galchaa.',
  },
  'auth.errorWeakPassword': {
    en: 'Password must be at least 6 characters.',
    am: 'የይለፍ ቃል ቢያንስ 6 ቁምፊዎች መሆን አለበት።',
    om: 'Jechi darbii yoo xiqqaate arfii 6 taʼuu qaba.',
  },
  'auth.errorInvalidCredentials': {
    en: 'Incorrect email or password. Please check and try again.',
    am: 'ኢሜይል ወይም የይለፍ ቃል ትክክል አይደለም። እባክዎ ደግመው ይሞክሩ።',
    om: 'Iimeelii ykn jechi darbii sirrii miti. Irra deebiʼaa yaalaa.',
  },
  'auth.errorEmailInUse': {
    en: 'An account with this email already exists. Try logging in.',
    am: 'በዚህ ኢሜይል የተመዘገበ መለያ አለ። ለመግባት ይሞክሩ።',
    om: 'Herregni iimeelii kanaan jiru duraan jira. Seenuuf yaalaa.',
  },
  'auth.errorPopupClosed': {
    en: 'Google sign-in was closed before finishing.',
    am: 'የGoogle መግቢያ ከመጠናቀቁ በፊት ተዘግቷል።',
    om: 'Seensi Google osoo hin xumuramin cufameera.',
  },
  'auth.errorProviderDisabled': {
    en: 'Email/password sign-in is not enabled yet in Firebase Authentication.',
    am: 'በኢሜይል እና በይለፍ ቃል መግባት በFirebase ውስጥ ገና አልነቃም።',
    om: 'Seensi iimeelii fi jecha darbii Firebase keessatti ammaaf hin banamne.',
  },
  'auth.errorNetwork': {
    en: 'Network error. You can still browse the menu without logging in.',
    am: 'የአውታረ መረብ ችግር። ሳይገቡ ምናሌውን መመልከት ይችላሉ።',
    om: 'Rakkoon neetworkii jira. Osoo hin seenin menu ilaaluu dandeessu.',
  },
  'auth.errorGeneric': {
    en: 'Could not sign in right now. You can still browse as a guest.',
    am: 'አሁን መግባት አልተቻለም። እንደ እንግዳ መቀጠል ይችላሉ።',
    om: 'Yeroo ammaa seenuun hin dandaʼamne. Akka keessummaatti itti fufuu dandeessu.',
  },

  // Menu screen (Part 2)
  'menu.title': { en: 'Our Menu', am: 'የእኛ ምናሌ', om: 'Menu Keenya' },
  'menu.subtitle': {
    en: 'Freshly prepared dishes with transparent ingredients and nutrition.',
    am: 'በግልጽ ንጥረ ነገሮች እና የአመጋገብ መረጃ የተዘጋጁ ትኩስ ምግቦች።',
    om: 'Nyaata haaraa qabiyyee fi faayidaa nyaataa ifa taʼeen qophaaʼe.',
  },
  'menu.empty': {
    en: 'No dishes available right now',
    am: 'በአሁኑ ጊዜ ምንም ምግቦች የሉም',
    om: 'Yeroo ammaa nyaanni qophaaʼe hin jiru',
  },
  'menu.backToWelcome': {
    en: 'Back',
    am: 'ተመለስ',
    om: 'Deebiʼi',
  },
  'menu.kcal': {
    en: '{calories} kcal',
    am: '{calories} ካሎሪ',
    om: '{calories} kcal',
  },
  'menu.viewDishAria': {
    en: 'Explore {name}',
    am: '{name}ን ይመልከቱ',
    om: '{name} ilaali',
  },
  'menu.photoUnavailable': {
    en: 'Photo unavailable',
    am: 'ፎቶ የለም',
    om: 'Suuraan hin jiru',
  },
  'menu.allCategories': {
    en: 'All',
    am: 'ሁሉም',
    om: 'Hunda',
  },
  'menu.todaysSpecial': {
    en: "Today's Special",
    am: 'የዛሬ ልዩ ምግብ',
    om: 'Addaa Harʼaa',
  },
  'menu.todaysSpecialSubtitle': {
    en: 'Handpicked highlights from our kitchen today',
    am: 'ዛሬ ከወጥ ቤታችን የተመረጡ ልዩ ምግቦች',
    om: 'Nyaata addaa harʼa mana nyaataa keenyaa filatame',
  },
  'menu.noDishesInCategory': {
    en: 'No dishes in this category right now',
    am: 'በዚህ ምድብ ውስጥ አሁን ምንም ምግቦች የሉም',
    om: 'Ramaddii kana keessatti ammaaf nyaanni hin jiru',
  },
  'menu.categoriesAria': {
    en: 'Menu categories',
    am: 'የምናሌ ምድቦች',
    om: 'Ramaddiiwwan menu',
  },
  'badge.new': {
    en: 'New',
    am: 'አዲስ',
    om: 'Haaraa',
  },
  'badge.chefsPick': {
    en: "Chef's Pick",
    am: 'የሼፍ ምርጫ',
    om: 'Filannoo Sheefii',
  },
  'badge.fasting': {
    en: 'Fasting',
    am: 'የጾም',
    om: 'Soomaa',
  },
  'badge.spicy': {
    en: 'Spicy',
    am: 'ቅመም የበዛበት',
    om: 'Gubaataa',
  },
  'badge.vegetarian': {
    en: 'Vegetarian',
    am: 'የአትክልት',
    om: 'Kuduraa Qofa',
  },
  'hotelInfo.heading': {
    en: 'Hotel & Dining Information',
    am: 'የሆቴል እና የምግብ ቤት መረጃ',
    om: 'Odeeffannoo Hoteelaa fi Nyaataa',
  },
  'hotelInfo.hours': {
    en: 'Opening Hours',
    am: 'የሥራ ሰዓት',
    om: 'Saʼaatii Hojii',
  },
  'hotelInfo.address': {
    en: 'Address',
    am: 'አድራሻ',
    om: 'Teessoo',
  },
  'hotelInfo.contact': {
    en: 'Contact',
    am: 'መገናኛ',
    om: 'Quunnamtii',
  },
  'hotelInfo.directions': {
    en: 'Open in Google Maps',
    am: 'በGoogle ካርታ ክፈት',
    om: 'Google Maps irratti bani',
  },
  'hotelInfo.links': {
    en: 'Connect With Us',
    am: 'ከእኛ ጋር ይገናኙ',
    om: 'Nu Quunnamaa',
  },
  'hotelInfo.gallery': {
    en: 'Hotel Gallery',
    am: 'የሆቴል ፎቶዎች',
    om: 'Suuraawwan Hoteelaa',
  },
  'hotelInfo.social.facebook': {
    en: 'Facebook',
    am: 'ፌስቡክ',
    om: 'Facebook',
  },
  'hotelInfo.social.instagram': {
    en: 'Instagram',
    am: 'ኢንስታግራም',
    om: 'Instagram',
  },
  'hotelInfo.social.tiktok': {
    en: 'TikTok',
    am: 'ቲክቶክ',
    om: 'TikTok',
  },
  'hotelInfo.social.telegram': {
    en: 'Telegram',
    am: 'ቴሌግራም',
    om: 'Telegram',
  },
  'hotelInfo.social.whatsapp': {
    en: 'WhatsApp',
    am: 'ዋትስአፕ',
    om: 'WhatsApp',
  },

  // Dish choice screen (Part 3 + 7C)
  'choice.title': { en: 'Choose a View', am: 'እይታ ይምረጡ', om: 'Ilaalcha Filadhu' },
  'choice.choosePrompt': {
    en: 'What would you like to explore?',
    am: 'ምን ማየት ይፈልጋሉ?',
    om: 'Maal ilaaluu barbaaddu?',
  },
  'choice.ingredients': { en: 'Ingredients', am: 'ንጥረ ነገሮች', om: 'Qabiyyee Nyaataa' },
  'choice.ingredientsSubtitle': {
    en: 'Explore every fresh component, spice, and culinary origin.',
    am: 'እያንዳንዱን ትኩስ ንጥረ ነገር፣ ቅመም እና አመጣጥ ይመልከቱ።',
    om: 'Qabiyyee haaraa, miʼeessituu fi madda nyaatichaa ilaalaa.',
  },
  'choice.benefits': { en: 'Benefits & Nutrition', am: 'ጥቅሞች እና አመጋገብ', om: 'Faayidaa fi Nyaata' },
  'choice.benefitsSubtitle': {
    en: 'See calorie breakdown, health contributions, and dietary notes.',
    am: 'የካሎሪ መጠን፣ የጤና ጥቅሞች እና የአመጋገብ ማስታወሻዎችን ይመልከቱ።',
    om: 'Qoodinsa kaalorii, faayidaa fayyaa fi yaadannoo nyaataa ilaalaa.',
  },
  'choice.caloriesTeaser': {
    en: '{calories} kcal · Nutrition',
    am: '{calories} ካሎሪ · አመጋገብ',
    om: '{calories} kcal · Nyaata',
  },
  'choice.backToMenu': { en: 'Back to Menu', am: 'ወደ ምናሌ ተመለስ', om: 'Gara Menu Deebiʼi' },
  'choice.unavailableTitle': {
    en: 'Dish currently unavailable',
    am: 'ይህ ምግብ በአሁኑ ጊዜ አይገኝም',
    om: 'Nyaanni kun yeroo ammaa hin argamu',
  },
  'choice.unavailableMessage': {
    en: 'This dish may have been removed or marked unavailable by the kitchen. Please choose another dish from our menu.',
    am: 'ይህ ምግብ ተሰርዞ ወይም ለጊዜው ቆሞ ሊሆን ይችላል። እባክዎ ከምናሌው ሌላ ምግብ ይምረጡ።',
    om: 'Nyaanni kun haqamuu ykn yeroof dhaabachuu dandaʼa. Mee menu irraa nyaata biraa filadhaa.',
  },
  'choice.allergensTitle': {
    en: 'Allergen Notes',
    am: 'የአለርጂ ማስታወሻዎች',
    om: 'Yaadannoo Alarjii',
  },
  'choice.galleryTitle': {
    en: 'More Photos',
    am: 'ተጨማሪ ፎቶዎች',
    om: 'Suuraawwan Dabalataa',
  },

  // Dish detail screens (Part 4)
  'detail.backToChoice': { en: 'Back', am: 'ተመለስ', om: 'Deebiʼi' },
  'detail.zoomPhotoAria': {
    en: 'View full-size photo of {name}',
    am: 'የ{name}ን ሙሉ ፎቶ ይመልከቱ',
    om: 'Suuraa guutuu {name} ilaali',
  },
  'detail.closeLightboxAria': {
    en: 'Close photo viewer',
    am: 'ፎቶ መመልከቻውን ዝጋ',
    om: 'Agarsiisaa suuraa cufi',
  },
  'ingredients.title': { en: 'Ingredients', am: 'ንጥረ ነገሮች', om: 'Qabiyyee Nyaataa' },
  'ingredients.empty': {
    en: 'No ingredient details listed yet.',
    am: 'የንጥረ ነገር ዝርዝር ገና አልተጨመረም።',
    om: 'Ibsi qabiyyee ammaaf hin galmoofne.',
  },
  'benefits.title': { en: 'Health Benefits', am: 'የጤና ጥቅሞች', om: 'Faayidaa Fayyaa' },
  'benefits.nutrition': { en: 'Nutrition Facts', am: 'የአመጋገብ መረጃ', om: 'Odeeffannoo Nyaataa' },
  'benefits.servingSize': { en: 'Serving Size', am: 'የአንድ ሰሐን መጠን', om: 'Hanga Saaxinii' },
  'benefits.calories': { en: 'Calories', am: 'ካሎሪ', om: 'Kaalorii' },
  'benefits.kcalUnit': { en: 'kcal', am: 'ካሎሪ', om: 'kcal' },
  'benefits.gramsUnit': { en: 'g', am: 'ግ', om: 'g' },
  'benefits.protein': { en: 'Protein', am: 'ፕሮቲን', om: 'Pirootiinii' },
  'benefits.carbs': { en: 'Carbs', am: 'ካርቦሃይድሬት', om: 'Kaarboohaayidireetii' },
  'benefits.fat': { en: 'Fat', am: 'ስብ', om: 'Cooma' },
  'benefits.fiber': { en: 'Fiber', am: 'ፋይበር', om: 'Faayibarii' },
  'benefits.summaryTitle': {
    en: 'Benefits Summary',
    am: 'የጥቅሞች ማጠቃለያ',
    om: 'Cuunfaa Faayidaa',
  },
  'benefits.aspectsTitle': {
    en: 'Contribution to Health Aspects',
    am: 'ለጤና ዘርፎች ያለው አስተዋጽኦ',
    om: 'Gumaacha Fayyaa',
  },
  'benefits.levelOfFive': { en: '{level} / 5', am: '{level} / 5', om: '{level} / 5' },
  'benefits.avoidWith': {
    en: 'Not Recommended With',
    am: 'ለማይመከሩ የጤና ሁኔታዎች',
    om: 'Haala Fayyaa Hin Gorfamne',
  },
  'benefits.empty': {
    en: 'No nutrition or health benefit details added yet.',
    am: 'የአመጋገብ ወይም የጤና ጥቅም ዝርዝር ገና አልተጨመረም።',
    om: 'Ibsi nyaataa fi faayidaa fayyaa ammaaf hin galmoofne.',
  },
  'benefits.disclaimer': {
    en: 'General information only, not medical advice. Please consult a doctor.',
    am: 'ለአጠቃላይ መረጃ ብቻ ነው እንጂ የሕክምና ምክር አይደለም። እባክዎ ሐኪም ያማክሩ።',
    om: 'Odeeffannoo waliigalaa qofaaf malee gorsa yaalaa miti. Mee doktora mariisisaa.',
  },

  // AI Assistant (Part 5)
  'ai.defaultName': {
    en: 'Dining Concierge',
    am: 'የምግብ አማካሪ',
    om: 'Gorsaa Nyaataa',
  },
  'ai.openAria': {
    en: 'Open dining assistant',
    am: 'የምግብ አማካሪውን ክፈት',
    om: 'Gorsaa nyaataa bani',
  },
  'ai.closeAria': {
    en: 'Close dining assistant',
    am: 'የምግብ አማካሪውን ዝጋ',
    om: 'Gorsaa nyaataa cufi',
  },
  'ai.clearChat': {
    en: 'Clear',
    am: 'አጽዳ',
    om: 'Haqi',
  },
  'ai.autoRead': {
    en: 'Auto-read',
    am: 'በራስ-ሰር አንብብ',
    om: 'Ofumaan dubbisi',
  },
  'ai.inputPlaceholder': {
    en: 'Ask about ingredients, calories, or allergies...',
    am: 'ስለ ንጥረ ነገሮች፣ ካሎሪ ወይም አለርጂ ይጠይቁ...',
    om: 'Waaʼee qabiyyee, kaalorii ykn alarjii gaafadhaa...',
  },
  'ai.sendAria': {
    en: 'Send message',
    am: 'መልእክት ላክ',
    om: 'Ergaa ergi',
  },
  'ai.micStartAria': {
    en: 'Start voice recording',
    am: 'የድምፅ ቀረጻ ጀምር',
    om: 'Waraabbii sagalee jalqabi',
  },
  'ai.micStopAria': {
    en: 'Stop voice recording',
    am: 'የድምፅ ቀረጻ አቁም',
    om: 'Waraabbii sagalee dhaabi',
  },
  'ai.listening': {
    en: 'Listening... Tap mic to send',
    am: 'በማዳመጥ ላይ... ለመላክ ማይኩን ይንኩ',
    om: 'Dhaggeeffachaa jira... erguuf maayikii tuqi',
  },
  'ai.transcribing': {
    en: 'Transcribing voice...',
    am: 'ድምፅን ወደ ጽሑፍ በመቀየር ላይ...',
    om: 'Sagalee gara barreeffamaatti jijjiiraa jira...',
  },
  'ai.thinking': {
    en: 'Thinking...',
    am: 'በማሰብ ላይ...',
    om: 'Yaadaa jira...',
  },
  'ai.playAria': {
    en: 'Read aloud',
    am: 'ጮክ ብለህ አንብብ',
    om: 'Sagaleedhaan dubbisi',
  },
  'ai.stopAria': {
    en: 'Stop reading',
    am: 'ንባብ አቁም',
    om: 'Dubbisuu dhaabi',
  },
  'ai.voiceFallbackNotice': {
    en: 'Using device voice for this language.',
    am: 'ለዚህ ቋንቋ የመሣሪያውን ድምፅ በመጠቀም ላይ።',
    om: 'Afaan kanaaf sagalee meeshaa fayyadamaa jira.',
  },
  'ai.ttsUnavailable': {
    en: 'Spoken playback is unavailable for this language on your device.',
    am: 'በመሣሪያዎ ላይ ለዚህ ቋንቋ የድምፅ ንባብ አይገኝም።',
    om: 'Sagaleen afaan kanaaf meeshaa keessan irratti hin argamu.',
  },
  'ai.micDenied': {
    en: 'Microphone permission denied. Please type your question or allow mic access.',
    am: 'የማይክሮፎን ፈቃድ ተከልክሏል። እባክዎ ይጻፉ ወይም ፈቃድ ይስጡ።',
    om: 'Hayyamni maayikiroofoonii dhorkameera. Mee barreessaa ykn hayyama kennaa.',
  },
  'ai.micNotFound': {
    en: 'No microphone found on this device. Please type your question.',
    am: 'በዚህ መሣሪያ ላይ ማይክሮፎን አልተገኘም። እባክዎ ይጻፉ።',
    om: 'Meeshaa kana irratti maayikiroofooniin hin argamne. Mee barreessaa.',
  },
  'ai.micInsecure': {
    en: 'Voice recording requires a secure (HTTPS) browser context. Please type instead.',
    am: 'የድምፅ ቀረጻ ደህንነቱ የተጠበቀ (HTTPS) ግንኙነት ይፈልጋል። እባክዎ ይጻፉ።',
    om: 'Waraabbiin sagalee qunnamtii nageenyaa (HTTPS) barbaada. Mee barreessaa.',
  },
  'ai.micEmpty': {
    en: 'Could not catch any speech. Please try speaking again or typing.',
    am: 'ንግግር አልተሰማም። እባክዎ እንደገና ይሞክሩ ወይም ይጻፉ።',
    om: 'Sagaleen hin dhagaʼamne. Irra deebiʼaa yaalaa ykn barreessaa.',
  },
  'ai.errorNetwork': {
    en: 'Unable to reach the assistant right now. Please try again.',
    am: 'አማካሪውን አሁን ማግኘት አልተቻለም። እባክዎ እንደገና ይሞክሩ።',
    om: 'Yeroo ammaa gorsaa argachuun hin dandaʼamne. Irra deebiʼaa yaalaa.',
  },
  'ai.errorTooLong': {
    en: 'Message is too long. Please shorten your question.',
    am: 'መልእክቱ በጣም ረጅም ነው። እባክዎ ያሳጥሩት።',
    om: 'Ergaan baayʼee dheeraa dha. Mee gabaabsaa.',
  },
  'ai.errorRateLimit': {
    en: 'You are sending messages quickly. Please wait a few seconds.',
    am: 'በፍጥነት መልእክቶችን እየላኩ ነው። እባክዎ ጥቂት ሰከንዶች ይጠብቁ።',
    om: 'Ergaa saffisaan ergaa jirtu. Mee sekoondii muraasa eegaa.',
  },
  'ai.suggestMenu1': {
    en: 'Which dish is lowest in calories?',
    am: 'ዝቅተኛ ካሎሪ ያለው ምግብ የቱ ነው?',
    om: 'Nyaanni kaalorii xiqqaa qabu isa kami?',
  },
  'ai.suggestMenu2': {
    en: 'Which dish has the most protein?',
    am: 'ከፍተኛ ፕሮቲን ያለው ምግብ የቱ ነው?',
    om: 'Nyaanni pirootiinii olaanaa qabu isa kami?',
  },
  'ai.suggestMenu3': {
    en: 'Any plant-based or light dishes?',
    am: 'የእፅዋት ወይም ቀላል ምግቦች አሉ?',
    om: 'Nyaanni biqilootaa ykn salphaan jiraa?',
  },
  'ai.suggestDish1': {
    en: 'What is this dish made from?',
    am: 'ይህ ምግብ ከምን ተዘጋጀ?',
    om: 'Nyaanni kun maaliin hojjetame?',
  },
  'ai.suggestDish2': {
    en: 'Tell me its calories and nutrition',
    am: 'ካሎሪውን እና የአመጋገብ መረጃውን ንገረኝ',
    om: 'Kaalorii fi faayidaa nyaataa isaa natti himi',
  },
  'ai.suggestDish3': {
    en: 'Who should avoid this dish?',
    am: 'ይህን ምግብ ማን መራቅ አለበት?',
    om: 'Nyaata kana eenyutu of eeggachuu qaba?',
  },

  // Common states, metadata defaults & placeholders
  'app.defaultTitle': {
    en: 'Hotel Digital Menu',
    am: 'የሆቴል ዲጂታል ምናሌ',
    om: 'Menu Dijitaalaa Hoteelaa',
  },
  'app.defaultDescription': {
    en: 'Freshly prepared hotel dishes with transparent ingredients and nutrition.',
    am: 'በግልጽ ንጥረ ነገሮች እና የአመጋገብ መረጃ የተዘጋጁ ትኩስ የሆቴል ምግቦች።',
    om: 'Nyaata hoteelaa haaraa qabiyyee fi faayidaa nyaataa ifa taʼeen qophaaʼe.',
  },
  'common.loading': { en: 'Loading...', am: 'በመጫን ላይ...', om: 'Feʼamaa jira...' },
  'common.error': {
    en: 'Something went wrong while loading data.',
    am: 'መረጃን በመጫን ላይ ሳለ ችግር ተፈጥሯል።',
    om: 'Odeeffannoo feʼuu irratti rakkoon uumameera.',
  },
  'common.errorHint': {
    en: 'Please check your connection and try again.',
    am: 'እባክዎ ግንኙነትዎን ያረጋግጡና እንደገና ይሞክሩ።',
    om: 'Mee walqunnamtii keessan mirkaneeffadhaatii irra deebiʼaa yaalaa.',
  },
  'common.empty': {
    en: 'Nothing to display yet.',
    am: 'እስካሁን የሚታይ ነገር የለም።',
    om: 'Ammatti wanti mulʼatu hin jiru.',
  },
  'common.retry': { en: 'Try Again', am: 'እንደገና ሞክር', om: 'Irra Deebiʼii Yaali' },
  'common.offlineNotice': {
    en: 'Offline mode — showing saved menu data.',
    am: 'ከመስመር ውጭ — የተቀመጠ የምናሌ መረጃ እየታየ ነው።',
    om: 'Interneetii malee — odeeffannoo menu olkaaʼame agarsiisaa jira.',
  },
  'common.skipToContent': {
    en: 'Skip to main content',
    am: 'ወደ ዋናው ይዘት እለፍ',
    om: 'Gara qabiyyee ijoo darbi',
  },
  'common.crashTitle': {
    en: 'Unable to display this view',
    am: 'ይህን ገጽ ማሳየት አልተቻለም',
    om: 'Fuula kana agarsiisuun hin dandaʼamne',
  },

  // 404 Not Found
  'notFound.title': {
    en: 'Page not found',
    am: 'ገጹ አልተገኘም',
    om: 'Fuulli hin argamne',
  },
  'notFound.message': {
    en: 'The page you requested does not exist or may have moved.',
    am: 'የጠየቁት ገጽ የለም ወይም ተዘዋውሯል።',
    om: 'Fuulli isin gaafattan hin jiru ykn jijjiirameera.',
  },
  'notFound.goHome': {
    en: 'Go to Welcome',
    am: 'ወደ መግቢያ ገጽ ሂድ',
    om: 'Gara Fuula Simannaa Deemi',
  },
};

export function createLocalizedFallback(en: string, am?: string, om?: string): L {
  return { en, ...(am ? { am } : {}), ...(om ? { om } : {}) };
}
