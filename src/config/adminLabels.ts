/**
 * Centralized admin interface labels across English, Amharic, and Afaan Oromo.
 * Kept separate from customer `uiText` so admin controls remain concise and independent.
 * Any missing or empty key in Amharic/Afaan Oromo falls back automatically to English.
 */

export type AdminLanguageCode = 'en' | 'am' | 'om';

export interface AdminLanguageOption {
  code: AdminLanguageCode;
  label: string;
  nativeLabel: string;
  available: boolean;
}

export const ADMIN_LANG_STORAGE_KEY = 'hotel_admin_ui_lang';

export const ADMIN_LANGUAGES: AdminLanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', available: true },
  { code: 'am', label: 'Amharic', nativeLabel: 'አማርኛ', available: true },
  { code: 'om', label: 'Afaan Oromo', nativeLabel: 'Afaan Oromoo', available: true },
];

export const adminLabels = {
  brandEyebrow: 'Hotel Admin',
  defaultWorkspaceTitle: 'Digital Menu Studio',
  topBar: {
    viewCustomerSite: 'View customer site',
    logOut: 'Log out',
    loggingOut: 'Signing out...',
    signedInLabel: 'Signed in',
    signedOutSuccess: 'Signed out of Admin Dashboard.',
    signOutFailed: 'Failed to sign out.',
    adminLanguageLabel: 'Admin UI language',
    allAdminSections: 'All Admin Sections',
    closeSectionsMenu: 'Close sections menu',
    offlineWarning:
      'You appear to be offline. Saving, deleting, and uploads are paused until your connection returns.',
    inactivityLoggedOut:
      'You were automatically signed out after 30 minutes of inactivity.',
  },
  nav: {
    adminNavigationAria: 'Admin navigation',
    mobileNavigationAria: 'Admin mobile navigation',
    dashboard: 'Dashboard',
    branding: 'Branding & Welcome',
    hotelInfo: 'Hotel Info',
    texts: 'Interface Texts',
    media: 'Media Library',
    categories: 'Categories',
    dishes: 'Dishes',
    ai: 'AI Assistant',
    customers: 'Customers',
    admins: 'Admins',
    dataTools: 'Data Tools',
    activityLog: 'Activity Log',
    help: 'Help & Guide',
    more: 'More',
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
    shortLabels: {
      dashboard: 'Home',
      branding: 'Branding',
      hotelInfo: 'Hotel Info',
      texts: 'Texts',
      media: 'Media',
      categories: 'Categories',
      dishes: 'Dishes',
      ai: 'AI',
      customers: 'Guests',
      admins: 'Admins',
      dataTools: 'Data',
      activityLog: 'Activity',
      help: 'Help',
    },
  },
  auth: {
    verifyingSession: 'Verifying administrator session...',
    loginTitle: 'Admin Sign In',
    loginSubtitle:
      'Sign in with an authorized administrator email and password.',
    emailLabel: 'Email Address',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Password',
    confirmPasswordLabel: 'Confirm Password',
    existingPasswordPlaceholder: 'Enter password',
    newPasswordPlaceholder: 'Minimum 10 characters',
    confirmPasswordPlaceholder: 'Re-enter password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    signInButton: 'Sign In',
    forgotPasswordLink: 'Forgot password?',
    forgotPasswordTitle: 'Reset Admin Password',
    forgotPasswordSubtitle:
      'Enter your administrator email address and we will send you a password reset link.',
    forgotPasswordSubmit: 'Send Reset Link',
    forgotPasswordBack: 'Back to Sign In',
    forgotPasswordSent:
      'If an administrator account exists for that email, a password reset link has been sent.',
    loginGenericError: 'Email or password is incorrect.',
    loginMissingFields: 'Please enter both your email address and password.',
    attemptsRemainingPrefix: 'Failed attempt. Attempts remaining before cooldown:',
    cooldownTitle: 'Too many failed attempts',
    cooldownPrefix: 'Please wait',
    cooldownSuffix: 'seconds before trying again.',
    bootstrapTitle: 'Create First Admin',
    bootstrapSubtitle:
      'No administrator exists yet. Create a new administrator account or sign in with an existing account. This screen locks permanently after the first admin is saved.',
    bootstrapCreateTab: 'Create New Account',
    bootstrapExistingTab: 'Existing Account',
    bootstrapCreateButton: 'Create First Admin',
    bootstrapSignInButton: 'Sign In & Set as First Admin',
    bootstrapCurrentAccountButton: 'Set Current Account as First Admin',
    currentlySignedInAs: 'Currently signed in as',
    signOutUseDifferentEmail: 'Sign out to use a different email',
    passwordStrengthLabel: 'Password strength',
    passwordStrengthWeak: 'Weak',
    passwordStrengthFair: 'Fair',
    passwordStrengthGood: 'Good',
    passwordStrengthStrong: 'Strong',
    passwordRequirementsHint:
      'Minimum 10 characters. Mix uppercase, lowercase, numbers, and symbols for a stronger password.',
    notAuthorizedTitle: 'Not authorized',
    notAuthorizedBody:
      'Only accounts registered in the administrators collection can access this area.',
    signedInAsLabel: 'Signed in as',
    logOutButton: 'Log out',
    backToCustomerSite: 'Return to customer site',
    placeholderTitle: 'Admin dashboard: coming next',
    inactivityNoticeTitle: 'Session timed out',
  },
  dashboard: {
    heading: 'Operations Overview',
    subheading:
      'Live status across your menu catalog, registered guests, content completeness, and recent admin activity.',
    totalDishes: 'Total Dishes',
    availableDishes: 'Available Now',
    hiddenDishes: 'Hidden Dishes',
    categoriesCount: 'Categories',
    registeredCustomers: 'Registered Customers',
    regularCustomers: 'Regular Customers',
    sampleDishesNotice:
      'Your database currently has 0 saved dishes; guests are seeing built-in sample dishes until you add dishes or load sample data in Data Tools.',
    attentionHeading: 'Needs Attention',
    missingTranslationsTitle: 'Dishes missing Amharic or Oromo translations',
    missingPhotosTitle: 'Dishes missing photos',
    reviewInDishes: 'Open Dishes',
    allCompleteMessage:
      'All saved dishes have photos and translations across all active languages.',
    recentActivityHeading: 'Recent Activity',
    recentActivitySubheading: 'Latest 10 changes saved by administrators',
    fullLogButton: 'Full Log',
    noActivityTitle: 'No activity yet',
    noActivityYet: 'No administrator changes recorded yet.',
    dishSingular: 'dish',
    dishPlural: 'dishes',
    needingAmOmText: 'needing AM/OM text',
    withoutPrimaryPhoto: 'without a primary photo',
    justNow: 'Just now',
  },
  sections: {
    branding: {
      title: 'Branding & Welcome Page',
      subtitle:
        'Customize your hotel identity, welcome copy, background imagery, guest sign-in visibility, and regular-customer visit threshold.',
      resetToDefault: 'Reset to default',
      livePreview: 'Live Welcome Preview',
    },
    hotelInfo: {
      title: 'Hotel Info',
      subtitle:
        'Manage your hotel address, contact links, opening hours, social profiles, footer copy, and photo gallery shown on the customer site.',
      addCustomLink: 'Add Custom Link',
      removeCustomLink: 'Remove',
      addGalleryPhoto: 'Add Gallery Photo',
      removePhoto: 'Remove photo',
    },
    texts: {
      title: 'Interface Texts',
      subtitle:
        'Customize every button, heading, message, and label seen by guests across all 3 languages.',
      autoTranslateMissing: 'Auto-translate missing',
      translatingProgress: 'Translating {done}/{total}...',
    },
    media: {
      title: 'Media Slots & Library',
      subtitle:
        'Update decorative customer screen imagery and manage uploaded WebP files across storage.',
      slotsTab: 'Media Slots',
      libraryTab: 'Media Library',
    },
    categories: {
      title: 'Categories',
      subtitle:
        'Organize dishes into browsable menu sections, control visibility, and drag to set display order.',
      addCategory: 'Add Category',
      emptyTitle: 'No categories created yet',
      emptyDesc:
        'While there are no categories, the customer menu hides the category filter bar and shows all available dishes together. Add categories whenever you want guests to filter by course.',
      createFirst: 'Create First Category',
    },
    dishes: {
      title: 'Dishes Catalog',
      subtitle:
        'Manage every dish, nutrition breakdown, ingredients, health aspects, avoid-with cautions, pricing, and photos.',
      totalLabel: 'total',
      liveLabel: 'live',
      hiddenLabel: 'hidden',
      missingTranslationsLabel: 'missing translations',
      missingPhotoLabel: 'missing photo',
      previewCustomerSite: 'Preview on customer site',
      addNewDish: 'Add New Dish',
      emptyTitle: 'No dishes yet',
      emptyDesc:
        'Create your first dish with ingredients, nutrition breakdown, health insights, and photos. New dishes start hidden until you publish them.',
      selectedSuffix: 'selected',
      clearSelection: 'Clear',
      bulkShow: 'Show',
      bulkHide: 'Hide',
      uncategorized: 'Uncategorized',
      bulkMoveCategory: 'Move Category',
      bulkDeleteSelected: 'Delete Selected',
      reorderTitle: 'Drag to Reorder Menu Position',
      reorderSubtitle:
        'Drag dishes or use the arrow buttons to set the exact display order on the customer menu.',
      savingOrder: 'Saving order...',
      newDishTitle: 'New Dish',
      editDishTitle: 'Edit Dish',
      backToDishes: 'Back to Dishes',
    },
    ai: {
      title: 'AI Dining Assistant Settings',
      subtitle:
        'Control assistant availability, multilingual persona, voice features, hotel-specific dining policies, and test live responses.',
      availabilityHeading: 'Availability & Capabilities',
      tipsHeading: 'Tips for strong extra instructions',
      testHeading: 'Test the Assistant',
      testSubtitle:
        'Text-only live test using the customer dining assistant with your currently saved settings and dishes.',
    },
    customers: {
      title: 'Customers Directory',
      subtitle:
        'Read-only overview of signed-up guests and visit frequency to recognize regular visitors.',
      exportCsv: 'Export CSV',
      totalSignedUp: 'Total Signed-Up Guests',
    },
    dataTools: {
      title: 'Data Tools & Multilingual Helper',
      subtitle:
        'Import sample dishes safely, export or restore catalog backups, and batch-translate missing Amharic and Afaan Oromo entries with review.',
      loadSampleTitle: 'Load Sample Dishes',
      loadSampleButton: 'Load Sample Data as Hidden Drafts',
      backupExportTitle: 'Backup Export (JSON)',
      downloadBackupButton: 'Download JSON Backup',
      preparingBackup: 'Preparing Backup...',
      backupImportTitle: 'Backup Import (Restore or Merge)',
      saveReviewedLabel: 'Save {count} Reviewed Translation(s)',
      discardDrafts: 'Discard Drafts',
    },
    activityLog: {
      title: 'Activity Log',
      subtitle:
        'Read-only audit trail of every menu, setting, media, and administrator change.',
    },
  },
  admins: {
    heading: 'Administrators',
    subheading:
      'Manage which signed-up accounts can access the Admin Dashboard.',
    addTitle: 'Add Administrator by Email',
    addHelper:
      'The person must sign up at least once on the customer site or sign-in screen so their user profile exists before you grant admin access.',
    emailPlaceholder: 'name@example.com',
    addButton: 'Grant Admin Access',
    activeAdminsHeading: 'Active Administrators',
    currentSessionBadge: 'Current session',
    administratorLabel: 'Administrator',
    emptyTitle: 'No administrators listed',
    emptyDesc: 'Add an administrator email above to grant dashboard access.',
    cannotRemoveSelf: 'You cannot remove your own active admin account.',
    cannotRemoveLast: 'At least one administrator must remain.',
    confirmRemoveTitle: 'Remove administrator?',
    confirmRemoveMessage:
      'This user will immediately lose access to the Admin Dashboard and admin APIs.',
    removeButton: 'Remove',
  },
  feedback: {
    saveChanges: 'Save changes',
    saving: 'Saving...',
    cancel: 'Cancel',
    discard: 'Discard',
    confirm: 'Confirm',
    unsavedChangesLabel: 'You have unsaved changes',
    retry: 'Try again',
    loading: 'Loading...',
    dismissNotification: 'Dismiss notification',
    loadErrorTitle: 'Could not load data',
  },
  dialogs: {
    unsavedNav: {
      title: 'Discard unsaved changes?',
      message:
        'You have unsaved edits on this screen. If you leave now, those changes will be lost.',
      confirmLabel: 'Discard changes',
      cancelLabel: 'Stay here',
    },
    deleteMedia: {
      titleInUse: 'Delete image currently in use?',
      titleUnused: 'Delete uploaded image?',
      confirmInUse: 'Delete anyway',
      confirmUnused: 'Delete image',
    },
    deleteCategoryEmpty: {
      title: 'Delete category?',
      messageTemplate:
        'Permanently delete "{name}"? No dishes are assigned to this category.',
      confirmLabel: 'Delete Category',
    },
    deleteCategoryResolve: {
      titleSingular: 'Category contains {count} dish',
      titlePlural: 'Category contains {count} dishes',
      moveLabel: 'Move dishes to another category',
      noOtherCategories: 'No other categories available to move to.',
      uncategorizeLabel: 'Leave dishes uncategorized',
      uncategorizeDesc: 'Keeps all dishes published without a category tag.',
      confirmLabel: 'Delete Category',
    },
    dishDelete: {
      singleTitleTemplate: 'Delete "{name}"?',
      multiTitleTemplate: 'Delete {count} selected dishes?',
      warning:
        'This permanently deletes the dish record(s) along with every attached sub-item and stored image. This action cannot be undone.',
      scanning: 'Scanning sub-items and stored images...',
      willDeleteHeading: 'The following data will be permanently deleted:',
      deletingLabel: 'Deleting...',
      singleConfirm: 'Delete Dish & Sub-Items',
      multiConfirmTemplate: 'Delete {count} Dishes',
    },
    dishEditorLeave: {
      title: 'Discard unsaved dish edits?',
      message:
        'You have unsaved changes in this dish editor. Leaving now will discard them.',
      confirmLabel: 'Discard & Leave',
      cancelLabel: 'Stay in Editor',
    },
    dishConflict: {
      deletedTitle: 'Recreate deleted dish?',
      updatedTitle: 'Overwrite newer dish changes?',
      deletedMessage:
        'Another administrator deleted this dish after you opened it. Saving will recreate it with your changes (last-write-wins).',
      updatedMessage:
        'Another administrator saved newer changes to this dish after you opened it. Saving now uses last-write-wins and will overwrite their edits.',
      confirmLabel: 'Save & Overwrite',
      reloadLabel: 'Reload Latest',
    },
    sampleImport: {
      title: 'Import sample dishes as hidden drafts?',
      messageTemplate:
        'This will add {count} sample dishes (with their ingredients, health aspects, and avoid-with cautions) to Firestore.\n\nEvery imported dish starts hidden (available = false), and your existing dishes will never be overwritten.',
      confirmLabel: 'Import Sample Dishes',
      importingLabel: 'Importing...',
    },
    rescanTranslations: {
      title: 'Discard unsaved translation drafts?',
      message:
        'Re-scanning the database will clear your unsaved Amharic and Afaan Oromo translation drafts above.',
      confirmLabel: 'Discard & Re-scan',
      cancelLabel: 'Keep Editing',
    },
  },
  validation: {
    requiredEnglish: 'English text is required.',
    invalidEmail: 'Please enter a valid email address.',
    passwordTooShort: 'Password must be at least 10 characters.',
    passwordsDoNotMatch: 'Passwords do not match.',
    maxLengthExceeded: 'Must be at most {max} characters.',
    numberOutOfRange: 'Value must be between {min} and {max}.',
    imageTypeOnly: 'Only image files (JPG, PNG, WebP, GIF, AVIF) are allowed.',
    imageTooLarge: 'Image must be 5 MB or smaller before compression.',
    invalidUrl: 'Please enter a valid http:// or https:// URL.',
    missingTranslationAria: 'Missing translation',
    enterEnglishFirst: 'Enter English text first before translating.',
    alreadyTranslated: 'Amharic and Afaan Oromo translations are already filled.',
    translateMissingButton: 'Translate missing languages',
    translatingButton: 'Translating...',
    aiDraftNotice: 'AI draft added — please review AM/OM tabs before saving.',
  },
  help: {
    heading: 'Owner & Admin Guide',
    subheading:
      'Step-by-step instructions for updating dishes, photos, prices, hotel contact details, and all 3 guest languages. Saved changes appear live on open customer screens without a reload.',
    safeguardsTitle: 'Editing Safeguards & Tips',
    safeguards: {
      unsavedTitle: 'Unsaved Changes Protection:',
      unsavedBody:
        'Switching tabs, signing out, or closing the browser prompts before discarding pending edits.',
      concurrentTitle: 'Concurrent Edits:',
      concurrentBody:
        'If two admins edit the same dish at once, Dish Editor alerts you and lets you reload latest or confirm last-write-wins.',
      keyboardTitle: 'Keyboard Navigation:',
      keyboardPrefix: 'Press',
      keyboardSuffix:
        'to close confirmation dialogs, and Tab/Enter across every form and toggle.',
      quickJumpTitle: 'Hotel Info & AI Settings:',
      quickJumpPrefix:
        'Need footer hours, phone, social links, or AI behavior adjustments? Jump directly to',
      quickJumpOr: 'or',
    },
    guides: [
      {
        id: 'add-dish',
        title: '1. Add a Dish & Publish',
        summary:
          'Create a dish with photos, nutrition, ingredients, health aspects, and cautions.',
        targetPath: '/admin/dishes',
        actionLabel: 'Open Dishes',
        steps: [
          'Open Dishes and select Add New Dish.',
          'Enter the English Dish Name (the only required field) and optional price, category, badges, or Today’s Special toggle.',
          'Use the tabs (Basic, Nutrition, Ingredients, Benefits, Health Aspects, Avoid-With, Photos & Allergens) then click Create Dish or Save changes.',
          'New dishes start hidden so you can inspect Customer Preview first; flip the status button (Hidden -> Available) in the dish list when ready.',
        ],
      },
      {
        id: 'add-category',
        title: '2. Add, Reorder & Safely Delete Categories',
        summary:
          'Organize the customer menu filter bar and custom category order.',
        targetPath: '/admin/categories',
        actionLabel: 'Open Categories',
        steps: [
          'Open Categories and click Add Category.',
          'Enter the English name, optional description, icon or emoji, and optional photo, then save.',
          'Drag rows to reorder categories or toggle visibility to hide a seasonal section.',
          'If you delete a category that has dishes, choose whether to move those dishes to another category or mark them uncategorized.',
        ],
      },
      {
        id: 'branding-logo',
        title: '3. Change Hotel Name, Tagline, Currency & Logo',
        summary:
          'Update the welcome screen identity with live 3-language and Light/Night preview.',
        targetPath: '/admin/branding',
        actionLabel: 'Open Branding',
        steps: [
          'Open Branding & Welcome.',
          'Edit Hotel Name, Tagline, Welcome Message, Default Currency, Regular Visit Threshold, or Guest Sign-In toggle.',
          'Upload a new Logo or Welcome Background photo using the image picker.',
          'Check the Live Welcome Preview across English, አማርኛ, Afaan Oromo, and Light/Night modes, then click Save changes.',
        ],
      },
      {
        id: 'change-photo',
        title: '4. Change Any Photo (≤ 5 MB Auto-WebP)',
        summary:
          'Update welcome art, choice split banners, hotel gallery, or dish images without leaving unused files.',
        targetPath: '/admin/media',
        actionLabel: 'Open Media Library',
        steps: [
          'Images are automatically validated (image files only, max 5 MB) and compressed to WebP before upload.',
          'For the Ingredients / Benefits choice cards, open Media Library -> Media Slots (Choice Cards).',
          'To swap an existing uploaded asset across every place that links to it, open Media Library -> Uploaded Media Library and click Replace.',
          'Dish photos, extra photos, and sub-item thumbnails are uploaded directly inside each Dish Editor tab.',
        ],
      },
      {
        id: 'edit-text',
        title: '5. Edit Any Customer-Facing Text',
        summary:
          'Change every button, heading, empty state, modal label, and social link label.',
        targetPath: '/admin/texts',
        actionLabel: 'Open Interface Texts',
        steps: [
          'Open Interface Texts and filter by group (Welcome, Menu, AI Assistant, Common, etc.) or search for any word the guest sees.',
          'Edit English, Amharic, or Afaan Oromo directly, or click Reset to restore the default phrasing.',
          'Click Save changes at the bottom to update open customer screens immediately.',
        ],
      },
      {
        id: 'translate',
        title: '6. Translate into Amharic & Afaan Oromo',
        summary:
          'Translate field-by-field or review all missing translations in one workspace.',
        targetPath: '/admin/data-tools',
        actionLabel: 'Open Data Tools',
        steps: [
          'Inside any Localized Field (Dish, Category, Branding, Hotel Info, Interface Texts), click Translate missing languages to draft አማርኛ and Afaan Oromo.',
          'For a complete sweep across all dishes, categories, settings, and UI texts, open Data Tools -> Translation Helper (Amharic & Afaan Oromo).',
          'Click Translate All Missing with Gemini, review/edit every suggestion inline, and click Save Reviewed Translation(s).',
        ],
      },
      {
        id: 'backup',
        title: '7. Back Up & Restore Catalog Data',
        summary:
          'Export settings, categories, and dishes to JSON or restore from a backup file.',
        targetPath: '/admin/data-tools',
        actionLabel: 'Open Backups',
        steps: [
          'Open Data Tools -> Backup Export (JSON) & Backup Import.',
          'Click Download JSON Backup to export Branding, Hotel Info, Media, AI Settings, Interface Texts, Categories, and Dishes (customer records are excluded).',
          'To restore, select a validated JSON backup, choose Merge (keep unrelated records) or Replace (overwrite catalog), type IMPORT to confirm, and run the import.',
        ],
      },
      {
        id: 'add-admin',
        title: '8. Add Another Administrator',
        summary:
          'Grant or revoke dashboard access without affecting customer sign-in.',
        targetPath: '/admin/admins',
        actionLabel: 'Open Admins',
        steps: [
          'Ask the colleague to sign up or sign in once on the customer site so their user account exists in Firebase Auth and users/{uid}.',
          'Open Admins, enter their exact email address, and click Grant Admin Access.',
          'The first-time admin setup screen locks permanently after the first admin is registered; new admins can only be added by an existing admin or Firebase Console.',
        ],
      },
    ],
  },
};

export type AdminLabels = typeof adminLabels;

type DeepPartial<T> = T extends readonly (infer U)[]
  ? readonly DeepPartial<U>[]
  : T extends Record<string, unknown>
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

const adminLabelsAm: DeepPartial<AdminLabels> = {
  brandEyebrow: 'የሆቴል አስተዳዳሪ',
  defaultWorkspaceTitle: 'ዲጂታል ሜኑ ስቱዲዮ',
  topBar: {
    viewCustomerSite: 'የደንበኛ ገጽ ይመልከቱ',
    logOut: 'ውጣ',
    loggingOut: 'በመውጣት ላይ...',
    signedInLabel: 'ገብተዋል',
    signedOutSuccess: 'ከአስተዳዳሪ ዳሽቦርድ ወጥተዋል።',
    signOutFailed: 'መውጣት አልተቻለም።',
    adminLanguageLabel: 'የአስተዳዳሪ በይነገጽ ቋንቋ',
    allAdminSections: 'ሁሉም የአስተዳዳሪ ክፍሎች',
    closeSectionsMenu: 'የክፍሎች ምናሌ ዝጋ',
    offlineWarning:
      'ከበይነመረብ የተቋረጡ ይመስላሉ። ግንኙነት እስኪመለስ ማስቀመጥ፣ መሰረዝ እና መጫን ታግዷል።',
    inactivityLoggedOut:
      'ለ30 ደቂቃ ያለ እንቅስቃሴ ስለቆዩ በራስ-ሰር ወጥተዋል።',
  },
  nav: {
    adminNavigationAria: 'የአስተዳዳሪ አሰሳ',
    mobileNavigationAria: 'የሞባይል አስተዳዳሪ አሰሳ',
    dashboard: 'ዳሽቦርድ',
    branding: 'ብራንዲንግ እና እንኳን ደህና መጡ',
    hotelInfo: 'የሆቴል መረጃ',
    texts: 'የበይነገጽ ጽሁፎች',
    media: 'ሚዲያ ቤተ-መጽሐፍት',
    categories: 'ምድቦች',
    dishes: 'ምግቦች',
    ai: 'AI ረዳት',
    customers: 'ደንበኞች',
    admins: 'አስተዳዳሪዎች',
    dataTools: 'የውሂብ መሣሪያዎች',
    activityLog: 'የእንቅስቃሴ መዝገብ',
    help: 'እገዛ እና መመሪያ',
    more: 'ተጨማሪ',
    collapseSidebar: 'የጎን አሞሌን ሰብስብ',
    expandSidebar: 'የጎን አሞሌን ዘርጋ',
    shortLabels: {
      dashboard: 'መነሻ',
      branding: 'ብራንዲንግ',
      hotelInfo: 'ሆቴል',
      texts: 'ጽሁፎች',
      media: 'ሚዲያ',
      categories: 'ምድቦች',
      dishes: 'ምግቦች',
      ai: 'AI',
      customers: 'እንግዶች',
      admins: 'አስተዳዳሪ',
      dataTools: 'ውሂብ',
      activityLog: 'መዝገብ',
      help: 'እገዛ',
    },
  },
  auth: {
    verifyingSession: 'የአስተዳዳሪ ክፍለ ጊዜ በማረጋገጥ ላይ...',
    loginTitle: 'የአስተዳዳሪ መግቢያ',
    loginSubtitle: 'በተፈቀደ የአስተዳዳሪ ኢሜይል እና የይለፍ ቃል ይግቡ።',
    emailLabel: 'የኢሜይል አድራሻ',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'የይለፍ ቃል',
    confirmPasswordLabel: 'የይለፍ ቃል ያረጋግጡ',
    existingPasswordPlaceholder: 'የይለፍ ቃል ያስገቡ',
    newPasswordPlaceholder: 'ቢያንስ 10 ቁምፊዎች',
    confirmPasswordPlaceholder: 'የይለፍ ቃል እንደገና ያስገቡ',
    showPassword: 'የይለፍ ቃል አሳይ',
    hidePassword: 'የይለፍ ቃል ደብቅ',
    signInButton: 'ግባ',
    forgotPasswordLink: 'የይለፍ ቃል ረሱ?',
    forgotPasswordTitle: 'የአስተዳዳሪ የይለፍ ቃል ዳግም ያስጀምሩ',
    forgotPasswordSubtitle:
      'የአስተዳዳሪ ኢሜይል አድራሻዎን ያስገቡ እና የይለፍ ቃል መቀየሪያ አገናኝ እንልክልዎታለን።',
    forgotPasswordSubmit: 'የመቀየሪያ አገናኝ ላክ',
    forgotPasswordBack: 'ወደ መግቢያ ተመለስ',
    forgotPasswordSent:
      'ለዚያ ኢሜይል የአስተዳዳሪ መለያ ካለ የይለፍ ቃል መቀየሪያ አገናኝ ተልኳል።',
    loginGenericError: 'ኢሜይሉ ወይም የይለፍ ቃሉ ትክክል አይደለም።',
    loginMissingFields: 'እባክዎ የኢሜይል አድራሻዎን እና የይለፍ ቃልዎን ያስገቡ።',
    attemptsRemainingPrefix: 'ያልተሳካ ሙከራ። ከእገዳ በፊት የቀሩ ሙከራዎች:',
    cooldownTitle: 'በጣም ብዙ ያልተሳኩ ሙከራዎች',
    cooldownPrefix: 'እባክዎ ይጠብቁ',
    cooldownSuffix: 'ሰከንዶች እንደገና ከመሞከርዎ በፊት።',
    bootstrapTitle: 'የመጀመሪያ አስተዳዳሪ ይፍጠሩ',
    bootstrapSubtitle:
      'እስካሁን አስተዳዳሪ የለም። አዲስ የአስተዳዳሪ መለያ ይፍጠሩ ወይም ባለው መለያ ይግቡ። የመጀመሪያው አስተዳዳሪ ከተቀመጠ በኋላ ይህ ገጽ በቋሚነት ይቆለፋል።',
    bootstrapCreateTab: 'አዲስ መለያ ፍጠር',
    bootstrapExistingTab: 'ያለ መለያ',
    bootstrapCreateButton: 'የመጀመሪያ አስተዳዳሪ ፍጠር',
    bootstrapSignInButton: 'ግባ እና የመጀመሪያ አስተዳዳሪ አድርግ',
    bootstrapCurrentAccountButton: 'የአሁኑን መለያ የመጀመሪያ አስተዳዳሪ አድርግ',
    currentlySignedInAs: 'አሁን የገቡት በ',
    signOutUseDifferentEmail: 'ሌላ ኢሜይል ለመጠቀም ይውጡ',
    passwordStrengthLabel: 'የይለፍ ቃል ጥንካሬ',
    passwordStrengthWeak: 'ደካማ',
    passwordStrengthFair: 'መካከለኛ',
    passwordStrengthGood: 'ጥሩ',
    passwordStrengthStrong: 'ጠንካራ',
    passwordRequirementsHint:
      'ቢያንስ 10 ቁምፊዎች። ለጠንካራ የይለፍ ቃል አቢይና ንዑስ ፊደላትን፣ ቁጥሮችን እና ምልክቶችን ያቀላቅሉ።',
    notAuthorizedTitle: 'ፈቃድ የለም',
    notAuthorizedBody:
      'ይህን ክፍል መድረስ የሚችሉት በአስተዳዳሪዎች ዝርዝር ውስጥ የተመዘገቡ መለያዎች ብቻ ናቸው።',
    signedInAsLabel: 'የገቡት በ',
    logOutButton: 'ውጣ',
    backToCustomerSite: 'ወደ ደንበኛ ገጽ ተመለስ',
    placeholderTitle: 'የአስተዳዳሪ ዳሽቦርድ: በቅርቡ ይመጣል',
    inactivityNoticeTitle: 'ክፍለ ጊዜው አልቋል',
  },
  dashboard: {
    heading: 'የስራ አጠቃላይ እይታ',
    subheading:
      'የምግብ ዝርዝርዎ፣ የተመዘገቡ እንግዶች፣ የይዘት ሙሉነት እና የቅርብ ጊዜ የአስተዳዳሪ እንቅስቃሴ ቀጥታ ሁኔታ።',
    totalDishes: 'ጠቅላላ ምግቦች',
    availableDishes: 'አሁን የሚገኙ',
    hiddenDishes: 'የተደበቁ ምግቦች',
    categoriesCount: 'ምድቦች',
    registeredCustomers: 'የተመዘገቡ ደንበኞች',
    regularCustomers: 'ቋሚ ደንበኞች',
    sampleDishesNotice:
      'ዳታቤዝዎ በአሁኑ ጊዜ 0 የተቀመጡ ምግቦች አሉት፤ ምግብ እስኪጨምሩ ወይም በውሂብ መሣሪያዎች ውስጥ ናሙና እስኪጭኑ እንግዶች ነባሪ ናሙና ምግቦችን ያያሉ።',
    attentionHeading: 'ትኩረት የሚፈልጉ',
    missingTranslationsTitle: 'የአማርኛ ወይም የኦሮምኛ ትርጉም የጎደላቸው ምግቦች',
    missingPhotosTitle: 'ፎቶ የጎደላቸው ምግቦች',
    reviewInDishes: 'ምግቦችን ክፈት',
    allCompleteMessage:
      'ሁሉም የተቀመጡ ምግቦች ፎቶዎች እና በሁሉም ንቁ ቋንቋዎች ትርጉሞች አሏቸው።',
    recentActivityHeading: 'የቅርብ ጊዜ እንቅስቃሴ',
    recentActivitySubheading: 'በአስተዳዳሪዎች የተቀመጡ የመጨረሻዎቹ 10 ለውጦች',
    fullLogButton: 'ሙሉ መዝገብ',
    noActivityTitle: 'እስካሁን እንቅስቃሴ የለም',
    noActivityYet: 'እስካሁን የተመዘገበ የአስተዳዳሪ ለውጥ የለም።',
    dishSingular: 'ምግብ',
    dishPlural: 'ምግቦች',
    needingAmOmText: 'አማ/ኦሮ ትርጉም የሚፈልጉ',
    withoutPrimaryPhoto: 'ዋና ፎቶ የሌላቸው',
    justNow: 'አሁን',
  },
  sections: {
    branding: {
      title: 'ብራንዲንግ እና የእንኳን ደህና መጡ ገጽ',
      subtitle:
        'የሆቴልዎን መለያ፣ የእንኳን ደህና መጡ ጽሁፍ፣ የጀርባ ምስል፣ የእንግዳ መግቢያ ታይነት እና የቋሚ ደንበኛ ጉብኝት ገደብ ያስተካክሉ።',
      resetToDefault: 'ወደ ነባሪ መልስ',
      livePreview: 'ቀጥታ የመግቢያ ቅድመ-እይታ',
    },
    hotelInfo: {
      title: 'የሆቴል መረጃ',
      subtitle:
        'በደንበኛ ገጹ ላይ የሚታዩትን የሆቴል አድራሻ፣ የመገናኛ አገናኞች፣ የስራ ሰዓታት፣ ማህበራዊ ገጾች፣ የግርጌ ጽሁፍ እና የፎቶ ማዕከለ-ስዕላት ያቀናብሩ።',
      addCustomLink: 'ብጁ አገናኝ ጨምር',
      removeCustomLink: 'አስወግድ',
      addGalleryPhoto: 'የማዕከለ-ስዕላት ፎቶ ጨምር',
      removePhoto: 'ፎቶ አስወግድ',
    },
    texts: {
      title: 'የበይነገጽ ጽሁፎች',
      subtitle:
        'እንግዶች በሁሉም 3 ቋንቋዎች የሚያዩትን እያንዳንዱን ቁልፍ፣ ርዕስ፣ መልዕክት እና መለያ ያስተካክሉ።',
      autoTranslateMissing: 'የጎደሉትን በራስ-ሰር ተርጉም',
      translatingProgress: 'በመተርጎም ላይ {done}/{total}...',
    },
    media: {
      title: 'የሚዲያ ቦታዎች እና ቤተ-መጽሐፍት',
      subtitle:
        'የደንበኛ ማያ ገጽ ማስዋቢያ ምስሎችን ያዘምኑ እና የተጫኑ የWebP ፋይሎችን ያቀናብሩ።',
      slotsTab: 'የሚዲያ ቦታዎች',
      libraryTab: 'ሚዲያ ቤተ-መጽሐፍት',
    },
    categories: {
      title: 'ምድቦች',
      subtitle:
        'ምግቦችን በሚታዩ የምናሌ ክፍሎች ያደራጁ፣ ታይነትን ይቆጣጠሩ እና የማሳያ ቅደም ተከተል ለማስተካከል ይጎትቱ።',
      addCategory: 'ምድብ ጨምር',
      emptyTitle: 'እስካሁን የተፈጠሩ ምድቦች የሉም',
      emptyDesc:
        'ምድቦች በሌሉበት ጊዜ የደንበኛ ምናሌው የምድብ ማጣሪያ አሞሌውን ደብቆ ሁሉንም የሚገኙ ምግቦች በአንድ ላይ ያሳያል። እንግዶች በምግብ አይነት እንዲያጣሩ ሲፈልጉ ምድቦችን ይጨምሩ።',
      createFirst: 'የመጀመሪያ ምድብ ፍጠር',
    },
    dishes: {
      title: 'የምግቦች ዝርዝር',
      subtitle:
        'እያንዳንዱን ምግብ፣ የአመጋገብ መረጃ፣ ግብዓቶች፣ የጤና ገጽታዎች፣ ጥንቃቄዎች፣ ዋጋ እና ፎቶዎች ያቀናብሩ።',
      totalLabel: 'ጠቅላላ',
      liveLabel: 'በመታየት ላይ',
      hiddenLabel: 'የተደበቁ',
      missingTranslationsLabel: 'የጎደሉ ትርጉሞች',
      missingPhotoLabel: 'የጎደለ ፎቶ',
      previewCustomerSite: 'በደንበኛ ገጽ ላይ ይመልከቱ',
      addNewDish: 'አዲስ ምግብ ጨምር',
      emptyTitle: 'እስካሁን ምግቦች የሉም',
      emptyDesc:
        'የመጀመሪያውን ምግብ ከግብዓቶች፣ ከአመጋገብ ዝርዝር፣ ከጤና መረጃ እና ከፎቶዎች ጋር ይፍጠሩ። አዲስ ምግቦች እስኪያትሟቸው ድረስ ተደብቀው ይቆያሉ።',
      selectedSuffix: 'ተመርጠዋል',
      clearSelection: 'አጽዳ',
      bulkShow: 'አሳይ',
      bulkHide: 'ደብቅ',
      uncategorized: 'ያልተመደበ',
      bulkMoveCategory: 'ምድብ ቀይር',
      bulkDeleteSelected: 'የተመረጡትን ሰርዝ',
      reorderTitle: 'የምናሌ ቅደም ተከተል ለማስተካከል ይጎትቱ',
      reorderSubtitle:
        'በደንበኛ ምናሌው ላይ የሚታየውን ትክክለኛ ቅደም ተከተል ለማዘጋጀት ምግቦችን ይጎትቱ ወይም የቀስት ቁልፎችን ይጠቀሙ።',
      savingOrder: 'ቅደም ተከተል በማስቀመጥ ላይ...',
      newDishTitle: 'አዲስ ምግብ',
      editDishTitle: 'ምግብ አርትዕ',
      backToDishes: 'ወደ ምግቦች ተመለስ',
    },
    ai: {
      title: 'የAI የምግብ ረዳት ቅንብሮች',
      subtitle:
        'የረዳቱን መገኘት፣ ባለብዙ ቋንቋ ባህሪ፣ የድምጽ አማራጮችን፣ የሆቴል መመሪያዎችን ይቆጣጠሩ እና ቀጥታ ምላሾችን ይሞክሩ።',
      availabilityHeading: 'መገኘት እና ችሎታዎች',
      tipsHeading: 'ለጠንካራ ተጨማሪ መመሪያዎች ምክሮች',
      testHeading: 'ረዳቱን ይሞክሩ',
      testSubtitle:
        'በአሁኑ ጊዜ የተቀመጡ ቅንብሮችዎን እና ምግቦችዎን በመጠቀም የደንበኛ ረዳቱን በጽሁፍ ብቻ ይሞክሩ።',
    },
    customers: {
      title: 'የደንበኞች ማውጫ',
      subtitle:
        'ቋሚ እንግዶችን ለመለየት የተመዘገቡ እንግዶች እና የጉብኝት ብዛት የንባብ ብቻ እይታ።',
      exportCsv: 'CSV አውርድ',
      totalSignedUp: 'ጠቅላላ የተመዘገቡ እንግዶች',
    },
    dataTools: {
      title: 'የውሂብ መሣሪያዎች እና የትርጉም አጋዥ',
      subtitle:
        'ናሙና ምግቦችን በደህና ያስገቡ፣ የምግብ ዝርዝር ምትኬዎችን ያውርዱ ወይም ይመልሱ፣ እና የጎደሉ የአማርኛ እና የኦሮምኛ ትርጉሞችን በግምገማ ይተርጉሙ።',
      loadSampleTitle: 'ናሙና ምግቦችን ጫን',
      loadSampleButton: 'ናሙና ውሂብን እንደተደበቁ ረቂቆች ጫን',
      backupExportTitle: 'ምትኬ ውሰድ (JSON)',
      downloadBackupButton: 'JSON ምትኬ አውርድ',
      preparingBackup: 'ምትኬ በማዘጋጀት ላይ...',
      backupImportTitle: 'ምትኬ አስገባ (መመለስ ወይም ማዋሃድ)',
      saveReviewedLabel: '{count} የተገመገሙ ትርጉም(ሞች) አስቀምጥ',
      discardDrafts: 'ረቂቆችን ተው',
    },
    activityLog: {
      title: 'የእንቅስቃሴ መዝገብ',
      subtitle:
        'የእያንዳንዱ ምናሌ፣ ቅንብር፣ ሚዲያ እና የአስተዳዳሪ ለውጥ የንባብ ብቻ የኦዲት መዝገብ።',
    },
  },
  admins: {
    heading: 'አስተዳዳሪዎች',
    subheading: 'የአስተዳዳሪ ዳሽቦርዱን መድረስ የሚችሉ የተመዘገቡ መለያዎችን ያቀናብሩ።',
    addTitle: 'አስተዳዳሪ በኢሜይል ጨምር',
    addHelper:
      'የአስተዳዳሪ ፈቃድ ከመስጠትዎ በፊት የተጠቃሚ መገለጫቸው እንዲኖር ግለሰቡ ቢያንስ አንድ ጊዜ በደንበኛ ገጹ ወይም በመግቢያ ገጹ ላይ መመዝገብ አለበት።',
    emailPlaceholder: 'name@example.com',
    addButton: 'የአስተዳዳሪ ፈቃድ ስጥ',
    activeAdminsHeading: 'ንቁ አስተዳዳሪዎች',
    currentSessionBadge: 'የአሁኑ ክፍለ ጊዜ',
    administratorLabel: 'አስተዳዳሪ',
    emptyTitle: 'ምንም አስተዳዳሪዎች አልተዘረዘሩም',
    emptyDesc: 'የዳሽቦርድ መዳረሻ ለመስጠት ከላይ የአስተዳዳሪ ኢሜይል ያክሉ።',
    cannotRemoveSelf: 'የራስዎን ንቁ የአስተዳዳሪ መለያ ማስወገድ አይችሉም።',
    cannotRemoveLast: 'ቢያንስ አንድ አስተዳዳሪ መቅረት አለበት።',
    confirmRemoveTitle: 'አስተዳዳሪ ይወገድ?',
    confirmRemoveMessage:
      'ይህ ተጠቃሚ ወዲያውኑ የአስተዳዳሪ ዳሽቦርዱን እና የአስተዳዳሪ ኤፒአይዎችን መድረስ ያቆማል።',
    removeButton: 'አስወግድ',
  },
  feedback: {
    saveChanges: 'ለውጦችን አስቀምጥ',
    saving: 'በማስቀመጥ ላይ...',
    cancel: 'ሰርዝ',
    discard: 'ተው',
    confirm: 'አረጋግጥ',
    unsavedChangesLabel: 'ያልተቀመጡ ለውጦች አሉዎት',
    retry: 'እንደገና ሞክር',
    loading: 'በመጫን ላይ...',
    dismissNotification: 'ማሳወቂያውን ዝጋ',
    loadErrorTitle: 'ውሂብ መጫን አልተቻለም',
  },
  dialogs: {
    unsavedNav: {
      title: 'ያልተቀመጡ ለውጦችን ይተዉ?',
      message:
        'በዚህ ማያ ገጽ ላይ ያልተቀመጡ አርትዖቶች አሉዎት። አሁን ከወጡ እነዚያ ለውጦች ይጠፋሉ።',
      confirmLabel: 'ለውጦችን ተው',
      cancelLabel: 'እዚሁ ቆይ',
    },
    deleteMedia: {
      titleInUse: 'በአሁኑ ጊዜ ጥቅም ላይ ያለ ምስል ይሰረዝ?',
      titleUnused: 'የተጫነው ምስል ይሰረዝ?',
      confirmInUse: 'ለማንኛውም ሰርዝ',
      confirmUnused: 'ምስሉን ሰርዝ',
    },
    deleteCategoryEmpty: {
      title: 'ምድብ ይሰረዝ?',
      messageTemplate:
        '"{name}" በቋሚነት ይሰረዝ? ለዚህ ምድብ የተመደቡ ምግቦች የሉም።',
      confirmLabel: 'ምድቡን ሰርዝ',
    },
    deleteCategoryResolve: {
      titleSingular: 'ምድቡ {count} ምግብ ይዟል',
      titlePlural: 'ምድቡ {count} ምግቦች ይዟል',
      moveLabel: 'ምግቦችን ወደ ሌላ ምድብ ውሰድ',
      noOtherCategories: 'ወደዚያ ለመውሰድ ሌሎች ምድቦች የሉም።',
      uncategorizeLabel: 'ምግቦችን ያለ ምድብ ተው',
      uncategorizeDesc: 'ሁሉንም ምግቦች ያለ ምድብ መለያ እንደታተሙ ያቆያል።',
      confirmLabel: 'ምድቡን ሰርዝ',
    },
    dishDelete: {
      singleTitleTemplate: '"{name}" ይሰረዝ?',
      multiTitleTemplate: '{count} የተመረጡ ምግቦች ይሰረዙ?',
      warning:
        'ይህ የምግቡን መዝገብ(ቦች) ከተያያዙ ንዑስ-ንጥሎች እና የተቀመጡ ምስሎች ጋር በቋሚነት ይሰርዛል። ይህ እርምጃ ሊመለስ አይችልም።',
      scanning: 'ንዑስ-ንጥሎችን እና የተቀመጡ ምስሎችን በመፈተሽ ላይ...',
      willDeleteHeading: 'የሚከተለው ውሂብ በቋሚነት ይሰረዛል:',
      deletingLabel: 'በመሰረዝ ላይ...',
      singleConfirm: 'ምግቡን እና ንዑስ-ንጥሎችን ሰርዝ',
      multiConfirmTemplate: '{count} ምግቦችን ሰርዝ',
    },
    dishEditorLeave: {
      title: 'ያልተቀመጡ የምግብ አርትዖቶች ይተዉ?',
      message:
        'በዚህ የምግብ አርታዒ ውስጥ ያልተቀመጡ ለውጦች አሉዎት። አሁን መውጣት ይሰርዛቸዋል።',
      confirmLabel: 'ተው እና ውጣ',
      cancelLabel: 'በአርታዒው ውስጥ ቆይ',
    },
    dishConflict: {
      deletedTitle: 'የተሰረዘው ምግብ እንደገና ይፈጠር?',
      updatedTitle: 'አዲሶቹ የምግብ ለውጦች ይተኩ?',
      deletedMessage:
        'እርስዎ ከከፈቱት በኋላ ሌላ አስተዳዳሪ ይህን ምግብ ሰርዞታል። ማስቀመጥ በእርስዎ ለውጦች እንደገና ይፈጥረዋል።',
      updatedMessage:
        'እርስዎ ከከፈቱት በኋላ ሌላ አስተዳዳሪ አዳዲስ ለውጦችን አስቀምጧል። አሁን ማስቀመጥ የእነርሱን አርትዖቶች ይተካል።',
      confirmLabel: 'አስቀምጥ እና ተካ',
      reloadLabel: 'የቅርብ ጊዜውን ጫን',
    },
    sampleImport: {
      title: 'ናሙና ምግቦች እንደተደበቁ ረቂቆች ይግቡ?',
      messageTemplate:
        'ይህ {count} ናሙና ምግቦችን (ከግብዓቶች፣ የጤና ገጽታዎች እና ጥንቃቄዎች ጋር) ወደ Firestore ያክላል።\n\nእያንዳንዱ የገባ ምግብ ተደብቆ ይጀምራል፣ እና ያሉት ምግቦችዎ በፍጹም አይተኩም።',
      confirmLabel: 'ናሙና ምግቦችን አስገባ',
      importingLabel: 'በማስገባት ላይ...',
    },
    rescanTranslations: {
      title: 'ያልተቀመጡ የትርጉም ረቂቆች ይተዉ?',
      message:
        'ዳታቤዙን እንደገና መፈተሽ ከላይ ያሉትን ያልተቀመጡ የአማርኛ እና የኦሮምኛ ትርጉም ረቂቆች ያጸዳል።',
      confirmLabel: 'ተው እና እንደገና ፈትሽ',
      cancelLabel: 'ማረም ቀጥል',
    },
  },
  validation: {
    requiredEnglish: 'የእንግሊዝኛ ጽሁፍ ያስፈልጋል።',
    invalidEmail: 'እባክዎ ትክክለኛ የኢሜይል አድራሻ ያስገቡ።',
    passwordTooShort: 'የይለፍ ቃል ቢያንስ 10 ቁምፊዎች መሆን አለበት።',
    passwordsDoNotMatch: 'የይለፍ ቃሎቹ አይዛመዱም።',
    maxLengthExceeded: 'ቢበዛ {max} ቁምፊዎች መሆን አለበት።',
    numberOutOfRange: 'እሴቱ በ{min} እና በ{max} መካከል መሆን አለበት።',
    imageTypeOnly: 'የምስል ፋይሎች (JPG, PNG, WebP, GIF, AVIF) ብቻ ይፈቀዳሉ።',
    imageTooLarge: 'ምስሉ ከመጨመቁ በፊት 5 MB ወይም ከዚያ በታች መሆን አለበት።',
    invalidUrl: 'እባክዎ ትክክለኛ http:// ወይም https:// አድራሻ ያስገቡ።',
    missingTranslationAria: 'ትርጉም ይጎድላል',
    enterEnglishFirst: 'ከመተርጎምዎ በፊት መጀመሪያ የእንግሊዝኛ ጽሁፍ ያስገቡ።',
    alreadyTranslated: 'የአማርኛ እና የኦሮምኛ ትርጉሞች ቀድሞውኑ ተሞልተዋል።',
    translateMissingButton: 'የጎደሉ ቋንቋዎችን ተርጉም',
    translatingButton: 'በመተርጎም ላይ...',
    aiDraftNotice: 'የAI ረቂቅ ታክሏል — እባክዎ ከማስቀመጥዎ በፊት የአማ/ኦሮ ትሮችን ይገምግሙ።',
  },
  help: {
    heading: 'የባለቤት እና የአስተዳዳሪ መመሪያ',
    subheading:
      'ምግቦችን፣ ፎቶዎችን፣ ዋጋዎችን፣ የሆቴል መገናኛ መረጃን እና ሁሉንም 3 የእንግዳ ቋንቋዎች ለማዘመን የደረጃ በደረጃ መመሪያ። የተቀመጡ ለውጦች ገጹን ሳያድሱ በተከፈቱ የደንበኛ ማያ ገጾች ላይ ወዲያውኑ ይታያሉ።',
    safeguardsTitle: 'የአርትዖት ጥበቃዎች እና ምክሮች',
    safeguards: {
      unsavedTitle: 'ያልተቀመጡ ለውጦች ጥበቃ:',
      unsavedBody:
        'ትሮችን ሲቀይሩ፣ ሲወጡ ወይም አሳሹን ሲዘጉ ያልተቀመጡ አርትዖቶችን ከመተውዎ በፊት ማረጋገጫ ይጠይቃል።',
      concurrentTitle: 'ተደራራቢ አርትዖቶች:',
      concurrentBody:
        'ሁለት አስተዳዳሪዎች አንድን ምግብ በአንድ ጊዜ ካረሙ፣ የምግብ አርታዒው ያሳውቅዎታል እና የቅርብ ጊዜውን እንዲጭኑ ወይም የመጨረሻ ጽሁፍ እንዲያረጋግጡ ይፈቅዳል።',
      keyboardTitle: 'የቁልፍ ሰሌዳ አሰሳ:',
      keyboardPrefix: 'የማረጋገጫ መስኮቶችን ለመዝጋት',
      keyboardSuffix:
        'ይጫኑ፣ እና በእያንዳንዱ ቅጽ እና መቀየሪያ ላይ Tab/Enter ይጠቀሙ።',
      quickJumpTitle: 'የሆቴል መረጃ እና AI ቅንብሮች:',
      quickJumpPrefix:
        'የግርጌ ሰዓታት፣ ስልክ፣ ማህበራዊ አገናኞች ወይም የAI ባህሪ ማስተካከያ ይፈልጋሉ? በቀጥታ ይሂዱ ወደ',
      quickJumpOr: 'ወይም',
    },
    guides: [
      {
        id: 'add-dish',
        title: '1. ምግብ ጨምር እና አትም',
        summary:
          'ምግብን ከፎቶዎች፣ ከአመጋገብ መረጃ፣ ከግብዓቶች፣ ከጤና ገጽታዎች እና ከጥንቃቄዎች ጋር ይፍጠሩ።',
        targetPath: '/admin/dishes',
        actionLabel: 'ምግቦችን ክፈት',
        steps: [
          'ምግቦችን ይክፈቱ እና አዲስ ምግብ ጨምር የሚለውን ይምረጡ።',
          'የእንግሊዝኛ የምግብ ስም (ብቸኛው አስፈላጊ መስክ) እና አማራጭ ዋጋ፣ ምድብ፣ ባጆች ወይም የዛሬ ልዩ መቀየሪያን ያስገቡ።',
          'ትሮችን (መሰረታዊ፣ አመጋገብ፣ ግብዓቶች፣ ጥቅሞች፣ የጤና ገጽታዎች፣ ጥንቃቄዎች፣ ፎቶዎች እና አለርጂዎች) ይጠቀሙ እና ምግብ ፍጠር ወይም ለውጦችን አስቀምጥ የሚለውን ጠቅ ያድርጉ።',
          'አዲስ ምግቦች መጀመሪያ የደንበኛ ቅድመ-እይታን እንዲያዩ ተደብቀው ይጀምራሉ፤ ዝግጁ ሲሆኑ በምግብ ዝርዝሩ ውስጥ የሁኔታ ቁልፉን (የተደበቀ -> የሚገኝ) ይቀይሩ።',
        ],
      },
      {
        id: 'add-category',
        title: '2. ምድቦችን ጨምር፣ ደርድር እና በደህና ሰርዝ',
        summary:
          'የደንበኛ ምናሌ ማጣሪያ አሞሌውን እና ብጁ የምድብ ቅደም ተከተልን ያደራጁ።',
        targetPath: '/admin/categories',
        actionLabel: 'ምድቦችን ክፈት',
        steps: [
          'ምድቦችን ይክፈቱ እና ምድብ ጨምር የሚለውን ጠቅ ያድርጉ።',
          'የእንግሊዝኛ ስም፣ አማራጭ መግለጫ፣ አዶ ወይም ኢሞጂ እና አማራጭ ፎቶ ያስገቡና ያስቀምጡ።',
          'ምድቦችን ለመደርደር ረድፎችን ይጎትቱ ወይም ወቅታዊ ክፍልን ለመደበቅ ታይነትን ይቀይሩ።',
          'ምግቦች ያሉትን ምድብ ከሰረዙ፣ እነዚያን ምግቦች ወደ ሌላ ምድብ መውሰድ ወይም ያለ ምድብ መተው ይችላሉ።',
        ],
      },
      {
        id: 'branding-logo',
        title: '3. የሆቴል ስም፣ መሪ ቃል፣ ምንዛሬ እና አርማ ቀይር',
        summary:
          'የመግቢያ ገጽ መለያውን በቀጥታ የ3-ቋንቋ እና የቀን/ምሽት ቅድመ-እይታ ያዘምኑ።',
        targetPath: '/admin/branding',
        actionLabel: 'ብራንዲንግ ክፈት',
        steps: [
          'ብራንዲንግ እና እንኳን ደህና መጡ ክፍልን ይክፈቱ።',
          'የሆቴል ስም፣ መሪ ቃል፣ የእንኳን ደህና መጡ መልዕክት፣ ነባሪ ምንዛሬ፣ የቋሚ ጉብኝት ገደብ ወይም የእንግዳ መግቢያ መቀየሪያን ያርትዑ።',
          'የምስል መምረጫውን በመጠቀም አዲስ አርማ ወይም የመግቢያ ጀርባ ፎቶ ይጫኑ።',
          'ቀጥታ የመግቢያ ቅድመ-እይታውን በEnglish፣ አማርኛ፣ Afaan Oromo እና በቀን/ምሽት ሁነታዎች ያረጋግጡ፣ ከዚያ ለውጦችን አስቀምጥ የሚለውን ጠቅ ያድርጉ።',
        ],
      },
      {
        id: 'change-photo',
        title: '4. ማንኛውንም ፎቶ ቀይር (≤ 5 MB ራስ-ሰር WebP)',
        summary:
          'ያልተጠቀሙ ፋይሎችን ሳይተዉ የመግቢያ ስዕል፣ የምርጫ ባነሮችን፣ የሆቴል ማዕከለ-ስዕላትን ወይም የምግብ ምስሎችን ያዘምኑ።',
        targetPath: '/admin/media',
        actionLabel: 'ሚዲያ ቤተ-መጽሐፍት ክፈት',
        steps: [
          'ምስሎች በራስ-ሰር ይረጋገጣሉ (የምስል ፋይሎች ብቻ፣ ከፍተኛ 5 MB) እና ከመጫናቸው በፊት ወደ WebP ይጨመቃሉ።',
          'ለግብዓቶች / ጥቅሞች ምርጫ ካርዶች፣ ሚዲያ ቤተ-መጽሐፍት -> የሚዲያ ቦታዎችን ይክፈቱ።',
          'የተጫነ ፋይልን በተገናኘበት ቦታ ሁሉ ለመቀየር፣ ሚዲያ ቤተ-መጽሐፍት -> ሚዲያ ቤተ-መጽሐፍትን ይክፈቱ እና ተካ የሚለውን ጠቅ ያድርጉ።',
          'የምግብ ፎቶዎች፣ ተጨማሪ ፎቶዎች እና የንዑስ-ንጥል ምስሎች በቀጥታ በእያንዳንዱ የምግብ አርታዒ ትር ውስጥ ይጫናሉ።',
        ],
      },
      {
        id: 'edit-text',
        title: '5. ማንኛውንም የደንበኛ ጽሁፍ አርትዕ',
        summary:
          'እንግዳው የሚያየውን እያንዳንዱን ቁልፍ፣ ርዕስ፣ ባዶ ሁኔታ፣ መስኮት እና የማህበራዊ አገናኝ መለያ ይቀይሩ።',
        targetPath: '/admin/texts',
        actionLabel: 'የበይነገጽ ጽሁፎችን ክፈት',
        steps: [
          'የበይነገጽ ጽሁፎችን ይክፈቱ እና በቡድን (እንኳን ደህና መጡ፣ ምናሌ፣ AI ረዳት፣ የጋራ ወዘተ) ያጣሩ ወይም እንግዳው የሚያየውን ማንኛውንም ቃል ይፈልጉ።',
          'English፣ አማርኛ ወይም Afaan Oromo በቀጥታ ያርትዑ፣ ወይም ነባሪውን ጽሁፍ ለመመለስ ዳግም አስጀምር የሚለውን ጠቅ ያድርጉ።',
          'የተከፈቱ የደንበኛ ገጾችን ወዲያውኑ ለማዘመን ከታች ለውጦችን አስቀምጥ የሚለውን ጠቅ ያድርጉ።',
        ],
      },
      {
        id: 'translate',
        title: '6. ወደ አማርኛ እና አፋን ኦሮሞ ተርጉም',
        summary:
          'በአንድ መስክ ወይም የጎደሉ ትርጉሞችን ሁሉ በአንድ የስራ ቦታ ውስጥ ይገምግሙ እና ይተርጉሙ።',
        targetPath: '/admin/data-tools',
        actionLabel: 'የውሂብ መሣሪያዎችን ክፈት',
        steps: [
          'በማንኛውም ባለብዙ ቋንቋ መስክ ውስጥ (ምግብ፣ ምድብ፣ ብራንዲንግ፣ የሆቴል መረጃ፣ የበይነገጽ ጽሁፎች) አማርኛ እና አፋን ኦሮሞ ረቂቅ ለመፍጠር የጎደሉ ቋንቋዎችን ተርጉም የሚለውን ጠቅ ያድርጉ።',
          'በሁሉም ምግቦች፣ ምድቦች፣ ቅንብሮች እና ጽሁፎች ላይ ለሙሉ ፍተሻ የውሂብ መሣሪያዎች -> የትርጉም አጋዥን ይክፈቱ።',
          'ሁሉንም የጎደሉ በGemini ተርጉም የሚለውን ጠቅ ያድርጉ፣ እያንዳንዱን ሐሳብ በመስመር ላይ ይገምግሙ/ያርትዑ እና የተገመገሙ ትርጉሞችን አስቀምጥ የሚለውን ጠቅ ያድርጉ።',
        ],
      },
      {
        id: 'backup',
        title: '7. የምናሌ ውሂብ ምትኬ ውሰድ እና መልስ',
        summary:
          'ቅንብሮችን፣ ምድቦችን እና ምግቦችን ወደ JSON ያውርዱ ወይም ከምትኬ ፋይል ይመልሱ።',
        targetPath: '/admin/data-tools',
        actionLabel: 'ምትኬዎችን ክፈት',
        steps: [
          'የውሂብ መሣሪያዎች -> ምትኬ ውሰድ (JSON) እና ምትኬ አስገባን ይክፈቱ።',
          'ብራንዲንግ፣ የሆቴል መረጃ፣ ሚዲያ፣ AI ቅንብሮች፣ የበይነገጽ ጽሁፎች፣ ምድቦች እና ምግቦችን ለማውረድ JSON ምትኬ አውርድ የሚለውን ጠቅ ያድርጉ (የደንበኛ መዝገቦች አይካተቱም)።',
          'ለመመለስ የተረጋገጠ JSON ምትኬ ይምረጡ፣ አዋህድ ወይም ተካ የሚለውን ይምረጡ፣ ለማረጋገጥ IMPORT ብለው ይጻፉ እና አስገባን ያሂዱ።',
        ],
      },
      {
        id: 'add-admin',
        title: '8. ሌላ አስተዳዳሪ ጨምር',
        summary:
          'የደንበኛ መግቢያን ሳይነኩ የዳሽቦርድ መዳረሻ ይስጡ ወይም ይሰርዙ።',
        targetPath: '/admin/admins',
        actionLabel: 'አስተዳዳሪዎችን ክፈት',
        steps: [
          'ባልደረባዎ በFirebase Auth እና users/{uid} ውስጥ መለያ እንዲኖረው በደንበኛ ገጹ ላይ አንድ ጊዜ እንዲመዘገብ ወይም እንዲገባ ይጠይቁ።',
          'አስተዳዳሪዎችን ይክፈቱ፣ ትክክለኛውን ኢሜይል ያስገቡ እና የአስተዳዳሪ ፈቃድ ስጥ የሚለውን ጠቅ ያድርጉ።',
          'የመጀመሪያው አስተዳዳሪ ከተመዘገበ በኋላ የመጀመሪያ ጊዜ ማዋቀሪያ ገጹ በቋሚነት ይቆለፋል፤ አዲስ አስተዳዳሪዎች በነባር አስተዳዳሪ ወይም በFirebase Console ብቻ ሊታከሉ ይችላሉ።',
        ],
      },
    ],
  },
};

const adminLabelsOm: DeepPartial<AdminLabels> = {
  brandEyebrow: 'Bulchaa Hoteelaa',
  defaultWorkspaceTitle: 'Istudiyoo Meenuu Dijitaalaa',
  topBar: {
    viewCustomerSite: 'Fuula maamilaa ilaali',
    logOut: 'Bahi',
    loggingOut: 'Bahaa jira...',
    signedInLabel: 'Seenteetta',
    signedOutSuccess: 'Daashboordii Bulchaa keessaa baateetta.',
    signOutFailed: 'Bahuun hin danda’amne.',
    adminLanguageLabel: 'Afaan fuula bulchaa',
    allAdminSections: 'Kutaalee Bulchaa Hunda',
    closeSectionsMenu: 'Meenuu kutaalee cufi',
    offlineWarning:
      'Interneeta irraa adda citeerta fakkaata. Hanga walqunnamtiin deebi’utti olkaa’uun, haquun fi olkaa’uun dhaabbateera.',
    inactivityLoggedOut:
      'Daqiiqaa 30 sochii malee waan turteef ofumaan baafamteetta.',
  },
  nav: {
    adminNavigationAria: 'Naannoftuu bulchaa',
    mobileNavigationAria: 'Naannoftuu moobaayilaa bulchaa',
    dashboard: 'Daashboordii',
    branding: 'Biraandingii fi Baga Nagaan',
    hotelInfo: 'Odeeffannoo Hoteelaa',
    texts: 'Barreeffamoota Fuulaa',
    media: 'Mana Kitaabaa Miidiyaa',
    categories: 'Ramaddiiwwan',
    dishes: 'Nyaatawwan',
    ai: 'Gargaaraa AI',
    customers: 'Maamiltoota',
    admins: 'Bulchitoota',
    dataTools: 'Meeshaalee Daataa',
    activityLog: 'Galmee Sochii',
    help: 'Gargaarsa fi Qajeelfama',
    more: 'Dabalata',
    collapseSidebar: 'Cinaa dhiphisi',
    expandSidebar: 'Cinaa bal’isi',
    shortLabels: {
      dashboard: 'Mana',
      branding: 'Biraandii',
      hotelInfo: 'Hoteela',
      texts: 'Barruu',
      media: 'Miidiyaa',
      categories: 'Ramaddii',
      dishes: 'Nyaata',
      ai: 'AI',
      customers: 'Keessummaa',
      admins: 'Bulchaa',
      dataTools: 'Daataa',
      activityLog: 'Galmee',
      help: 'Gargaarsa',
    },
  },
  auth: {
    verifyingSession: 'Yeroo bulchaa mirkaneessaa jira...',
    loginTitle: 'Seensa Bulchaa',
    loginSubtitle: 'Imeelii fi jecha iccitii bulchaa hayyamameen seeni.',
    emailLabel: 'Teessoo Imeelii',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Jecha Iccitii',
    confirmPasswordLabel: 'Jecha Iccitii Mirkaneessi',
    existingPasswordPlaceholder: 'Jecha iccitii galchi',
    newPasswordPlaceholder: 'Yoo xiqqaate arfiiwwan 10',
    confirmPasswordPlaceholder: 'Jecha iccitii irra deebi’ii galchi',
    showPassword: 'Jecha iccitii agarsiisi',
    hidePassword: 'Jecha iccitii dhoksi',
    signInButton: 'Seeni',
    forgotPasswordLink: 'Jecha iccitii irraanfattee?',
    forgotPasswordTitle: 'Jecha Iccitii Bulchaa Haaromsi',
    forgotPasswordSubtitle:
      'Teessoo imeelii bulchaa kee galchi; geessituu jecha iccitii haaromsu siif ergina.',
    forgotPasswordSubmit: 'Geessituu Haaromsaa Ergi',
    forgotPasswordBack: 'Gara Seensaatti Deebi’i',
    forgotPasswordSent:
      'Imeelii sanaaf eenyummaan bulchaa yoo jiraate geessituun haaromsaa ergameera.',
    loginGenericError: 'Imeeliin ykn jechi iccitii sirrii miti.',
    loginMissingFields: 'Maaloo teessoo imeelii fi jecha iccitii kee galchi.',
    attemptsRemainingPrefix: 'Yaalii hin milkoofne. Yaaliiwwan hafan:',
    cooldownTitle: 'Yaalii dogoggoraa baay’ee',
    cooldownPrefix: 'Maaloo eegi',
    cooldownSuffix: 'sekondii osoo irra deebitee hin yaalin dura.',
    bootstrapTitle: 'Bulchaa Jalqabaa Uumi',
    bootstrapSubtitle:
      'Hanga ammaatti bulchaan hin jiru. Eenyummaa bulchaa haaraa uumi ykn kan jiruun seeni. Erga bulchaan jalqabaa olkaa’amee booda fuulli kun dhaabbataan cufama.',
    bootstrapCreateTab: 'Eenyummaa Haaraa Uumi',
    bootstrapExistingTab: 'Eenyummaa Jiru',
    bootstrapCreateButton: 'Bulchaa Jalqabaa Uumi',
    bootstrapSignInButton: 'Seeniiti Bulchaa Jalqabaa Taasisi',
    bootstrapCurrentAccountButton: 'Eenyummaa Ammaa Bulchaa Jalqabaa Taasisi',
    currentlySignedInAs: 'Yeroo ammaa kan seente',
    signOutUseDifferentEmail: 'Imeelii biraa fayyadamuuf bahi',
    passwordStrengthLabel: 'Jabina jecha iccitii',
    passwordStrengthWeak: 'Laafaa',
    passwordStrengthFair: 'Giddugaleessa',
    passwordStrengthGood: 'Gaarii',
    passwordStrengthStrong: 'Cimaa',
    passwordRequirementsHint:
      'Yoo xiqqaate arfiiwwan 10. Jabinaaf qubee gurguddaa, xixiqqaa, lakkoofsotaa fi mallattoolee walitti maki.',
    notAuthorizedTitle: 'Hayyama hin qabu',
    notAuthorizedBody:
      'Kutaalee kana seenuu kan danda’an eenyummaalee galmee bulchitootaa keessa jiran qofa.',
    signedInAsLabel: 'Kan seente',
    logOutButton: 'Bahi',
    backToCustomerSite: 'Gara fuula maamilaatti deebi’i',
    placeholderTitle: 'Daashboordii bulchaa: dhiyootti dhufa',
    inactivityNoticeTitle: 'Yeroon tursaa xumurameera',
  },
  dashboard: {
    heading: 'Cuunfaa Hojii',
    subheading:
      'Haala kallattii meenuu nyaataa, keessummoota galmaa’anii, guutummaa qabiyyee fi sochii bulchaa dhiyoo.',
    totalDishes: 'Nyaatawwan Waliigalaa',
    availableDishes: 'Amma Kan Argaman',
    hiddenDishes: 'Nyaatawwan Dhokatan',
    categoriesCount: 'Ramaddiiwwan',
    registeredCustomers: 'Maamiltoota Galmaa’an',
    regularCustomers: 'Maamiltoota Dhaabbataa',
    sampleDishesNotice:
      'Kuusaa keessa yeroo ammaa nyaatawwan olkaa’aman 0 jiru; hanga nyaata dabaltanitti ykn Meeshaalee Daataa keessatti fakkeenya fe’attanitti keessummoonni nyaata fakkeenyaa argu.',
    attentionHeading: 'Xiyyeeffannoo Barbaadu',
    missingTranslationsTitle: 'Nyaatawwan hiika Amaariffaa ykn Afaan Oromoo hir’atan',
    missingPhotosTitle: 'Nyaatawwan suuraa hir’atan',
    reviewInDishes: 'Nyaatawwan Bani',
    allCompleteMessage:
      'Nyaatawwan olkaa’aman hundi suuraalee fi hiika afaanota hojii irra jiran hundaan qabu.',
    recentActivityHeading: 'Sochii Dhiyoo',
    recentActivitySubheading: 'Jijjiiramoota 10 dhumaa bulchitootaan olkaa’aman',
    fullLogButton: 'Galmee Guutuu',
    noActivityTitle: 'Hanga ammaatti sochiin hin jiru',
    noActivityYet: 'Jijjiiramni bulchaa galmaa’e hin jiru.',
    dishSingular: 'nyaata',
    dishPlural: 'nyaatawwan',
    needingAmOmText: 'barreeffama AM/OM barbaadan',
    withoutPrimaryPhoto: 'suuraa ijoo hin qabne',
    justNow: 'Amma',
  },
  sections: {
    branding: {
      title: 'Biraandingii fi Fuula Baga Nagaan',
      subtitle:
        'Eenyummaa hoteela keessanii, barreeffama simannaa, suuraa duubaa, mul’ina seensa keessummaa fi daangaa daawwannaa maamilaa dhaabbataa sirreessaa.',
      resetToDefault: 'Gara durtiitti deebisi',
      livePreview: 'Ilaalcha Kallattii Simannaa',
    },
    hotelInfo: {
      title: 'Odeeffannoo Hoteelaa',
      subtitle:
        'Teessoo hoteelaa, geessituu qunnamtii, sa’aatii hojii, marsariitii hawaasaa, barreeffama jalaa fi galarii suuraa fuula maamilaa irratti mul’atan bulchaa.',
      addCustomLink: 'Geessituu Dhuunfaa Dabali',
      removeCustomLink: 'Haqi',
      addGalleryPhoto: 'Suuraa Galarii Dabali',
      removePhoto: 'Suuraa haqi',
    },
    texts: {
      title: 'Barreeffamoota Fuulaa',
      subtitle:
        'Qabduu, mata-duree, ergaa fi mallattoo keessummoonni afaanota 3 hundaan argan hunda sirreessaa.',
      autoTranslateMissing: 'Kan hir’atan ofumaan hiiki',
      translatingProgress: 'Hiikaa jira {done}/{total}...',
    },
    media: {
      title: 'Iddoo Miidiyaa fi Mana Kitaabaa',
      subtitle:
        'Suuraalee miidhaginaa fuula maamilaa haaromsaa fi faayiloota WebP olkaa’aman bulchaa.',
      slotsTab: 'Iddoo Miidiyaa',
      libraryTab: 'Mana Kitaabaa Miidiyaa',
    },
    categories: {
      title: 'Ramaddiiwwan',
      subtitle:
        'Nyaatawwan kutaalee meenuutiin qindeessaa, mul’ina to’adhaa, tartiiba mul’inaa sirreessuuf harkisaa.',
      addCategory: 'Ramaddii Dabali',
      emptyTitle: 'Ramaddiileen uumaman hin jiran',
      emptyDesc:
        'Yeroo ramaddiileen hin jirretti meenuun maamilaa baarii calaltuu ramaddii dhoksee nyaatawwan jiran hunda walitti agarsiisa. Keessummoonni gosa nyaataan akka calalaniif ramaddii dabalaa.',
      createFirst: 'Ramaddii Jalqabaa Uumi',
    },
    dishes: {
      title: 'Galmee Nyaatawwanii',
      subtitle:
        'Nyaata hunda, ibsa nyaataa, mi’eessituuwwan, faayidaalee fayyaa, of-eeggannoowwan, gatii fi suuraalee bulchaa.',
      totalLabel: 'waliigala',
      liveLabel: 'mul’ataa',
      hiddenLabel: 'dhokataa',
      missingTranslationsLabel: 'hiika hir’ate',
      missingPhotoLabel: 'suuraa hir’ate',
      previewCustomerSite: 'Fuula maamilaa irratti ilaali',
      addNewDish: 'Nyaata Haaraa Dabali',
      emptyTitle: 'Hanga ammaatti nyaanni hin jiru',
      emptyDesc:
        'Mi’eessituuwwan, ibsa nyaataa, odeeffannoo fayyaa fi suuraalee waliin nyaata jalqabaa uumaa. Nyaatawwan haaraan hanga maxxansitanitti dhokatanii turu.',
      selectedSuffix: 'filatame',
      clearSelection: 'Qulqulleessi',
      bulkShow: 'Agarsiisi',
      bulkHide: 'Dhoksi',
      uncategorized: 'Ramaddii Malee',
      bulkMoveCategory: 'Ramaddii Jijjiiri',
      bulkDeleteSelected: 'Filataman Haqi',
      reorderTitle: 'Bakka Meenuu Tartiiba Keessaniif Harkisaa',
      reorderSubtitle:
        'Tartiiba sirrii meenuu maamilaa irratti mul’atu qindeessuuf nyaatawwan harkisaa ykn qabduu xiyyaa fayyadamaa.',
      savingOrder: 'Tartiiba olkaa’aa jira...',
      newDishTitle: 'Nyaata Haaraa',
      editDishTitle: 'Nyaata Gulaali',
      backToDishes: 'Gara Nyaatawwaniitti Deebi’i',
    },
    ai: {
      title: 'Qindaa’ina Gargaaraa Nyaataa AI',
      subtitle:
        'Argamuu gargaaraa, amala afaanota hedduu, tajaajila sagalee, qajeelfamoota hoteelaa to’adhaa fi deebiiwwan kallattii yaalaa.',
      availabilityHeading: 'Argamuu fi Dandeettiiwwan',
      tipsHeading: 'Gorsaawwan qajeelfama dabalataa cimaaf',
      testHeading: 'Gargaaraa Yaali',
      testSubtitle:
        'Qindaa’inaa fi nyaatawwan amma olkaa’aman fayyadamuun gargaaraa maamilaa barreeffamaan qofa yaalaa.',
    },
    customers: {
      title: 'Galmee Maamiltootaa',
      subtitle:
        'Keessummoota irra deddeebiyan adda baasuuf ilaalcha dubbisa-qofa keessummoota galmaa’anii fi baay’ina daawwannaa.',
      exportCsv: 'CSV Buusi',
      totalSignedUp: 'Keessummoota Galmaa’an Waliigalaa',
    },
    dataTools: {
      title: 'Meeshaalee Daataa fi Gargaaraa Afaanotaa',
      subtitle:
        'Nyaatawwan fakkeenyaa nageenyaan galchaa, kuusaa meenuu baasaa ykn deebisaa, fi barreeffamoota Amaariffaa fi Afaan Oromoo hir’atan gamaaggamaan hiikaa.',
      loadSampleTitle: 'Nyaatawwan Fakkeenyaa Fe’i',
      loadSampleButton: 'Daataa Fakkeenyaa Akka Wixinii Dhokataatti Fe’i',
      backupExportTitle: 'Kuusaa Baasi (JSON)',
      downloadBackupButton: 'Kuusaa JSON Buusi',
      preparingBackup: 'Kuusaa qopheessaa jira...',
      backupImportTitle: 'Kuusaa Galchi (Deebisuu ykn Walitti Makuu)',
      saveReviewedLabel: 'Hiikawwan Gamaaggamaman {count} Olkaa’i',
      discardDrafts: 'Wixineewwan Dhiisi',
    },
    activityLog: {
      title: 'Galmee Sochii',
      subtitle:
        'Galmee odiitii dubbisa-qofa jijjiirama meenuu, qindaa’ina, miidiyaa fi bulchaa hundaa.',
    },
  },
  admins: {
    heading: 'Bulchitoota',
    subheading:
      'Eenyummaalee galmaa’an kanneen Daashboordii Bulchaa seenuu danda’an bulchaa.',
    addTitle: 'Imeeliin Bulchaa Dabali',
    addHelper:
      'Osoof hayyama bulchaa hin kennin dura namni sun yoo xiqqaate al tokko fuula maamilaa ykn seensaa irratti galmaa’uun eenyummaan isaa jiraachuu qaba.',
    emailPlaceholder: 'name@example.com',
    addButton: 'Hayyama Bulchaa Kenni',
    activeAdminsHeading: 'Bulchitoota Hojii Irra Jiran',
    currentSessionBadge: 'Yeroo ammaa',
    administratorLabel: 'Bulchaa',
    emptyTitle: 'Bulchaan tarreeffame hin jiru',
    emptyDesc: 'Daashboordii akka seenaniif armaan olitti imeelii bulchaa dabalaa.',
    cannotRemoveSelf: 'Eenyummaa bulchaa kee hojii irra jiru haquu hin dandeessu.',
    cannotRemoveLast: 'Yoo xiqqaate bulchaan tokko hafuu qaba.',
    confirmRemoveTitle: 'Bulchaan haqamuu?',
    confirmRemoveMessage:
      'Fayyadamaan kun yeroodhuma sana Daashboordii Bulchaa fi API bulchaa fayyadamuu dhaaba.',
    removeButton: 'Haqi',
  },
  feedback: {
    saveChanges: 'Jijjiiramoota olkaa’i',
    saving: 'Olkaa’aa jira...',
    cancel: 'Haqi',
    discard: 'Dhiisi',
    confirm: 'Mirkaneessi',
    unsavedChangesLabel: 'Jijjiiramoota hin olkaa’amin qabda',
    retry: 'Irra deebi’ii yaali',
    loading: 'Fe’aa jira...',
    dismissNotification: 'Beeksisa cufi',
    loadErrorTitle: 'Daataa fe’uun hin danda’amne',
  },
  dialogs: {
    unsavedNav: {
      title: 'Jijjiiramoota hin olkaa’amin dhiistuu?',
      message:
        'Fuula kana irratti gulaallii hin olkaa’amin qabda. Amma yoo baate jijjiiramoonni sun ni badu.',
      confirmLabel: 'Jijjiiramoota dhiisi',
      cancelLabel: 'Asuma turi',
    },
    deleteMedia: {
      titleInUse: 'Suuraan amma hojii irra jiru haqamuu?',
      titleUnused: 'Suuraan olkaa’ame haqamuu?',
      confirmInUse: 'Akkasumas haqi',
      confirmUnused: 'Suuraa haqi',
    },
    deleteCategoryEmpty: {
      title: 'Ramaddii haquu?',
      messageTemplate:
        '"{name}" dhaabbataan haquu? Nyaanni ramaddii kanaaf ramadame hin jiru.',
      confirmLabel: 'Ramaddii Haqi',
    },
    deleteCategoryResolve: {
      titleSingular: 'Ramaddichi nyaata {count} qaba',
      titlePlural: 'Ramaddichi nyaatawwan {count} qaba',
      moveLabel: 'Nyaatawwan gara ramaddii biraatti dabarsi',
      noOtherCategories: 'Ramaddiin biraa itti dabarsan hin jiru.',
      uncategorizeLabel: 'Nyaatawwan ramaddii malee dhiisi',
      uncategorizeDesc: 'Nyaatawwan hunda mallattoo ramaddii malee maxxanfamanii tursa.',
      confirmLabel: 'Ramaddii Haqi',
    },
    dishDelete: {
      singleTitleTemplate: '"{name}" haquu?',
      multiTitleTemplate: 'Nyaatawwan filataman {count} haquu?',
      warning:
        'Kun galmee nyaataa(wwan) fi miiltoowwan hunda akkasumas suuraalee olkaa’aman dhaabbataan haqa. Gochi kun deebi’uu hin danda’u.',
      scanning: 'Miiltoowwanii fi suuraalee olkaa’aman sakatta’aa jira...',
      willDeleteHeading: 'Daataan armaan gadii dhaabbataan haqama:',
      deletingLabel: 'Haqaa jira...',
      singleConfirm: 'Nyaataa fi Miiltoowwan Haqi',
      multiConfirmTemplate: 'Nyaatawwan {count} Haqi',
    },
    dishEditorLeave: {
      title: 'Gulaallii nyaataa hin olkaa’amin dhiistuu?',
      message:
        'Gulaalaa nyaataa kana keessatti jijjiiramoota hin olkaa’amin qabda. Amma bahuun ni haqa.',
      confirmLabel: 'Dhiisiitii Bahi',
      cancelLabel: 'Gulaalaa Keessa Turi',
    },
    dishConflict: {
      deletedTitle: 'Nyaata haqame irra deebitee uumtaa?',
      updatedTitle: 'Jijjiiramoota nyaataa haaraa bakka buustaa?',
      deletedMessage:
        'Erga ati bantee booda bulchaan biraa nyaata kana haqeera. Olkaa’uun jijjiirama keetiin irra deebi’ee uuma.',
      updatedMessage:
        'Erga ati bantee booda bulchaan biraa jijjiirama haaraa olkaa’eera. Amma olkaa’uun gulaallii isaanii ni bakka buusa.',
      confirmLabel: 'Olkaa’iiti Bakka Buusi',
      reloadLabel: 'Kan Dhiyoo Fe’i',
    },
    sampleImport: {
      title: 'Nyaatawwan fakkeenyaa akka wixinii dhokataatti galchuu?',
      messageTemplate:
        'Kun nyaatawwan fakkeenyaa {count} (mi’eessituuwwan, faayidaalee fayyaa fi of-eeggannoo waliin) gara Firestoretti dabala.\n\nNyaanni gale hundi dhokataa ta’ee jalqaba; nyaatawwan kee jiran tasumaa hin bakka bu’an.',
      confirmLabel: 'Nyaatawwan Fakkeenyaa Galchi',
      importingLabel: 'Galchaa jira...',
    },
    rescanTranslations: {
      title: 'Wixinee hiikaa hin olkaa’amin dhiistuu?',
      message:
        'Kuusaa irra deebi’anii sakatta’uun wixinee hiika Amaariffaa fi Afaan Oromoo armaan olii hin olkaa’amin ni qulqulleessa.',
      confirmLabel: 'Dhiisiitii Irra Deebi’ii Sakatta’i',
      cancelLabel: 'Gulaaluu Itti Fufi',
    },
  },
  validation: {
    requiredEnglish: 'Barreeffamni Afaan Ingilizii barbaachisaadha.',
    invalidEmail: 'Maaloo teessoo imeelii sirrii galchi.',
    passwordTooShort: 'Jechi iccitii yoo xiqqaate arfiiwwan 10 ta’uu qaba.',
    passwordsDoNotMatch: 'Jechootni iccitii wal hin simne.',
    maxLengthExceeded: 'Baay’inaan arfiiwwan {max} caaluu hin qabu.',
    numberOutOfRange: 'Gatiin {min} fi {max} gidduu ta’uu qaba.',
    imageTypeOnly: 'Faayiloonni suuraa (JPG, PNG, WebP, GIF, AVIF) qofti hayyamamu.',
    imageTooLarge: 'Suuraan osoo hin dhiphifamin dura 5 MB ykn isaa gadi ta’uu qaba.',
    invalidUrl: 'Maaloo geessituu http:// ykn https:// sirrii galchi.',
    missingTranslationAria: 'Hiikni hir’ateera',
    enterEnglishFirst: 'Osoo hin hiikin dura barreeffama Ingilizii galchi.',
    alreadyTranslated: 'Hiikni Amaariffaa fi Afaan Oromoo durumaan guutamaniiru.',
    translateMissingButton: 'Afaanota hir’atan hiiki',
    translatingButton: 'Hiikaa jira...',
    aiDraftNotice: 'Wixiniin AI dabalameera — olkaa’uun dura caancalloota AM/OM gamaaggami.',
  },
  help: {
    heading: 'Qajeelfama Abbaa fi Bulchaa',
    subheading:
      'Qajeelfama tarkaanfii-tarkaanfii nyaatawwan, suuraalee, gatiiwwan, qunnamtii hoteelaa fi afaanota keessummaa 3 hunda haaromsuuf gargaaru. Jijjiiramoonni olkaa’aman fuula maamilaa baname irratti haaromsa malee yeroodhuma sana mul’atu.',
    safeguardsTitle: 'Eeggannoowwan Gulaallii fi Gorsaawwan',
    safeguards: {
      unsavedTitle: 'Eeggannoo Jijjiirama Hin Olkaa’amin:',
      unsavedBody:
        'Caancalloota jijjiiruu, bahuu ykn biraawzarii cufuun dura gulaalliiwwan hin olkaa’amin akka hin badne si gaafata.',
      concurrentTitle: 'Gulaallii Yeroo Tokkoo:',
      concurrentBody:
        'Bulchitoonni lama yeroo tokko nyaata walfakkaataa yoo gulaalan, Gulaalaan Nyaataa si beeksisee kan dhiyoo akka fe’attu ykn kan dhumaa akka mirkaneessitu siif hayyama.',
      keyboardTitle: 'Naannoftuu Kiiboordii:',
      keyboardPrefix: 'Saanduqoota mirkaneessaa cufuuf',
      keyboardSuffix:
        'dhiibi, fi unka fi jijjiirtuu hunda keessatti Tab/Enter fayyadami.',
      quickJumpTitle: 'Odeeffannoo Hoteelaa fi Qindaa’ina AI:',
      quickJumpPrefix:
        'Sa’aatii jalaa, bilbila, geessituu hawaasaa ykn sirreeffama AI barbaaddaa? Kallattiin gara',
      quickJumpOr: 'ykn',
    },
    guides: [
      {
        id: 'add-dish',
        title: '1. Nyaata Dabaliitii Maxxansi',
        summary:
          'Suuraalee, ibsa nyaataa, mi’eessituuwwan, faayidaalee fayyaa fi of-eeggannoowwan waliin nyaata uumi.',
        targetPath: '/admin/dishes',
        actionLabel: 'Nyaatawwan Bani',
        steps: [
          'Nyaatawwan baniitii Nyaata Haaraa Dabali filadhu.',
          'Maqaa Nyaataa Ingilizii (dirqama tokko qofa) fi fedhii irratti gatii, ramaddii, mallattoolee ykn filannoo Addaa Har’aa galchi.',
          'Caancalloota (Bu’uura, Ibsa Nyaataa, Mi’eessituu, Faayidaalee, Haala Fayyaa, Of-eeggannoo, Suuraa & Alerjii) fayyadamii Nyaata Uumi ykn Jijjiiramoota Olkaa’i cuqaasi.',
          'Nyaatawwan haaraan dura Ilaalcha Maamilaa akka ilaaltuuf dhokatanii jalqabu; yeroo qophaa’u tarree nyaataa keessatti haala isaa (Dhokataa -> Argama) jijjiiri.',
        ],
      },
      {
        id: 'add-category',
        title: '2. Ramaddii Dabali, Tartiibessii fi Nageenyaan Haqi',
        summary:
          'Baarii calaltuu meenuu maamilaa fi tartiiba ramaddii dhuunfaa qindeessi.',
        targetPath: '/admin/categories',
        actionLabel: 'Ramaddiiwwan Bani',
        steps: [
          'Ramaddiiwwan baniitii Ramaddii Dabali cuqaasi.',
          'Maqaa Ingilizii, ibsa fedhii, mallattoo ykn emoji fi suuraa fedhii galchii olkaa’i.',
          'Ramaddiiwwan tartiibessuuf tarreewwan harkisi ykn kutaa waqtii dhoksuuf mul’ina jijjiiri.',
          'Ramaddii nyaata qabu yoo haqxe, nyaatawwan sana gara ramaddii biraatti dabarsuu ykn ramaddii malee dhiisuu filadhu.',
        ],
      },
      {
        id: 'branding-logo',
        title: '3. Maqaa Hoteelaa, Dhaadannoo, Maallaqaa fi Aasxaa Jijjiiri',
        summary:
          'Eenyummaa fuula simannaa ilaalcha afaanota-3 fi Guyyaa/Halkanii kallattiin haaromsi.',
        targetPath: '/admin/branding',
        actionLabel: 'Biraandingii Bani',
        steps: [
          'Biraandingii fi Baga Nagaan bani.',
          'Maqaa Hoteelaa, Dhaadannoo, Ergaa Simannaa, Maallaqa Durtii, Daangaa Daawwannaa Dhaabbataa ykn Seensa Keessummaa gulaali.',
          'Filattuu suuraa fayyadamuun Aasxaa haaraa ykn Suuraa Duubaa Simannaa olkaa’i.',
          'Ilaalcha Kallattii Simannaa afaanota English, አማርኛ, Afaan Oromoo fi haala Guyyaa/Halkanii keessatti ilaaliitii Jijjiiramoota Olkaa’i cuqaasi.',
        ],
      },
      {
        id: 'change-photo',
        title: '4. Suuraa Kamiyyuu Jijjiiri (≤ 5 MB Ofumaan WebP)',
        summary:
          'Faayiloota hin fayyadamne osoo hin dhiisin fakkii simannaa, baanara filannoo, galarii hoteelaa ykn suuraa nyaataa haaromsi.',
        targetPath: '/admin/media',
        actionLabel: 'Mana Kitaabaa Miidiyaa Bani',
        steps: [
          'Suuraaleen ofumaan mirkanaa’u (faayila suuraa qofa, ol’aanaa 5 MB) fi osoo hin olkaa’amin gara WebPtti dhiphifamu.',
          'Kaardiiwwan filannoo Mi’eessituu / Faayidaaleetiif, Mana Kitaabaa Miidiyaa -> Iddoo Miidiyaa bani.',
          'Suuraa olkaa’ame bakka inni hidhame hundatti jijjiiruuf, Mana Kitaabaa Miidiyaa baniitii Bakka Buusi cuqaasi.',
          'Suuraaleen nyaataa, suuraaleen dabalataa fi suuraaleen xixiqqoon kallattiin caancallii Gulaalaa Nyaataa keessatti olkaa’amu.',
        ],
      },
      {
        id: 'edit-text',
        title: '5. Barreeffama Maamilaan Mul’atu Kamiyyuu Gulaali',
        summary:
          'Qabduu, mata-duree, haala duwwaa, saanduqaa fi mallattoo geessituu hawaasaa hunda jijjiiri.',
        targetPath: '/admin/texts',
        actionLabel: 'Barreeffamoota Fuulaa Bani',
        steps: [
          'Barreeffamoota Fuulaa baniitii gareedhaan calali (Simannaa, Meenuu, Gargaaraa AI, Waliigalaa kkf) ykn jecha keessummaan argu kamiyyuu barbaadi.',
          'English, Amaariffaa ykn Afaan Oromoo kallattiin gulaali, ykn jecha durtiitti deebisuuf Irra Deebi’ii Sirreessi cuqaasi.',
          'Fuulota maamilaa banaman yeroodhuma sana haaromsuuf jala irratti Jijjiiramoota Olkaa’i cuqaasi.',
        ],
      },
      {
        id: 'translate',
        title: '6. Gara Amaariffaa fi Afaan Oromootti Hiiki',
        summary:
          'Dirree tokkoon tokkoon hiiki ykn hiikawwan hir’atan hunda iddoo hojii tokko keessatti gamaaggami.',
        targetPath: '/admin/data-tools',
        actionLabel: 'Meeshaalee Daataa Bani',
        steps: [
          'Dirree Afaanota Hedduu kamiyyuu keessatti (Nyaata, Ramaddii, Biraandingii, Odeeffannoo Hoteelaa, Barreeffamoota Fuulaa) wixinee አማርኛ fi Afaan Oromoo uumuuf Afaanota hir’atan hiiki cuqaasi.',
          'Sakatta’iinsa guutuu nyaatawwan, ramaddiiwwan, qindaa’inootaa fi barreeffamoota fuulaa irratti gochuuf Meeshaalee Daataa -> Gargaaraa Hiikaa bani.',
          'Kan Hir’atan Hunda Geminiin Hiiki cuqaasi, yaada hunda sararuma irratti gamaaggami/gulaaliitii Hiikawwan Gamaaggamaman Olkaa’i cuqaasi.',
        ],
      },
      {
        id: 'backup',
        title: '7. Kuusaa Meenuu Olkaa’ii Deebisi',
        summary:
          'Qindaa’inoota, ramaddiiwwanii fi nyaatawwan gara JSONtti baasi ykn faayila kuusaa irraa deebisi.',
        targetPath: '/admin/data-tools',
        actionLabel: 'Kuusaalee Bani',
        steps: [
          'Meeshaalee Daataa -> Kuusaa Baasi (JSON) & Kuusaa Galchi bani.',
          'Biraandingii, Odeeffannoo Hoteelaa, Miidiyaa, Qindaa’ina AI, Barreeffamoota Fuulaa, Ramaddiiwwanii fi Nyaatawwan baasuuf Kuusaa JSON Buusi cuqaasi (galmeen maamilaa hin dabalamu).',
          'Deebisuuf, kuusaa JSON mirkanaa’e filadhu, Walitti Maki ykn Bakka Buusi filadhu, mirkaneessuuf IMPORT barreessiitii galchuu jalqabi.',
        ],
      },
      {
        id: 'add-admin',
        title: '8. Bulchaa Biraa Dabali',
        summary:
          'Seensa maamilaa osoo hin tuqin hayyama daashboordii kenni ykn kaasi.',
        targetPath: '/admin/admins',
        actionLabel: 'Bulchitoota Bani',
        steps: [
          'Hiriyaan hojii kee eenyummaan isaa Firebase Auth fi users/{uid} keessatti akka uumamuuf fuula maamilaa irratti al tokko akka galmaa’u ykn seenu gaafadhu.',
          'Bulchitoota bani, imeelii sirrii isaanii galchiitii Hayyama Bulchaa Kenni cuqaasi.',
          'Erga bulchaan jalqabaa galmaa’ee booda fuulli qindaa’ina jalqabaa dhaabbataan cufama; bulchitoonni haaraan bulchaa jiruun ykn Firebase Console qofaan dabalamuu danda’u.',
        ],
      },
    ],
  },
};

function mergeWithFallback<T>(base: T, override: unknown): T {
  if (override === undefined || override === null) {
    return base;
  }
  if (typeof base === 'string') {
    return (typeof override === 'string' && override.trim().length > 0
      ? override
      : base) as unknown as T;
  }
  if (Array.isArray(base)) {
    if (!Array.isArray(override) || override.length === 0) {
      return base;
    }
    return base.map((item, idx) =>
      mergeWithFallback(item, override[idx])
    ) as unknown as T;
  }
  if (typeof base === 'object' && base !== null) {
    const out: Record<string, unknown> = {};
    const overrideObj =
      typeof override === 'object' && override !== null
        ? (override as Record<string, unknown>)
        : {};
    for (const [key, val] of Object.entries(base as Record<string, unknown>)) {
      out[key] = mergeWithFallback(val, overrideObj[key]);
    }
    return out as T;
  }
  return base;
}

const resolvedLabelsCache: Partial<Record<AdminLanguageCode, AdminLabels>> = {
  en: adminLabels,
};

export function getAdminLabels(lang: AdminLanguageCode): AdminLabels {
  const existing = resolvedLabelsCache[lang];
  if (existing) return existing;

  const merged =
    lang === 'am'
      ? mergeWithFallback(adminLabels, adminLabelsAm)
      : lang === 'om'
        ? mergeWithFallback(adminLabels, adminLabelsOm)
        : adminLabels;

  resolvedLabelsCache[lang] = merged;
  return merged;
}

export function loadStoredAdminLanguage(): AdminLanguageCode {
  try {
    const raw = window.localStorage.getItem(ADMIN_LANG_STORAGE_KEY);
    if (raw === 'am' || raw === 'om' || raw === 'en') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export function saveStoredAdminLanguage(lang: AdminLanguageCode): void {
  try {
    window.localStorage.setItem(ADMIN_LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

let activeAdminLanguage: AdminLanguageCode =
  typeof window !== 'undefined' ? loadStoredAdminLanguage() : 'en';

export function getActiveAdminLanguage(): AdminLanguageCode {
  return activeAdminLanguage;
}

export function setActiveAdminLanguage(lang: AdminLanguageCode): void {
  activeAdminLanguage = lang;
}

export function getActiveAdminLabels(): AdminLabels {
  return getAdminLabels(activeAdminLanguage);
}
