import { defaultUiText } from './defaultUiText';

export type UiTextGroupId =
  | 'all'
  | 'welcome'
  | 'menu'
  | 'choice'
  | 'ingredients'
  | 'benefits'
  | 'ai'
  | 'auth'
  | 'errors'
  | 'common';

export const UI_TEXT_GROUPS: { id: UiTextGroupId; label: string }[] = [
  { id: 'all', label: 'All Keys' },
  { id: 'welcome', label: 'Welcome' },
  { id: 'menu', label: 'Menu' },
  { id: 'choice', label: 'Choice' },
  { id: 'ingredients', label: 'Ingredients' },
  { id: 'benefits', label: 'Benefits' },
  { id: 'ai', label: 'AI Assistant' },
  { id: 'auth', label: 'Auth' },
  { id: 'errors', label: 'Errors & Warnings' },
  { id: 'common', label: 'Common' },
];

/**
 * Exhaustive registry of UI text keys actually read by customer-facing code
 * (including dynamic `lang.${code}` and `auth.error*` calls).
 */
export const APP_USED_UI_KEYS: readonly string[] = [
  // LanguageSwitcher (dynamic `lang.${code}`)
  'lang.en',
  'lang.am',
  'lang.om',
  'lang.switcherAria',

  // ThemeToggle
  'theme.light',
  'theme.dark',
  'theme.toggleAria',

  // WelcomePage
  'welcome.title',
  'welcome.start',
  'welcome.login',
  'welcome.signup',
  'welcome.logout',
  'welcome.optionalLoginHint',
  'welcome.welcomeBack',
  'welcome.welcomeBackRegular',
  'welcome.regularBadge',
  'welcome.guestFallbackName',
  'welcome.connectionNotice',

  // AuthModal (including dynamic `auth.error*`)
  'auth.loginTitle',
  'auth.signupTitle',
  'auth.loginSubtitle',
  'auth.signupSubtitle',
  'auth.nameLabel',
  'auth.namePlaceholder',
  'auth.emailLabel',
  'auth.emailPlaceholder',
  'auth.passwordLabel',
  'auth.passwordPlaceholder',
  'auth.submitLogin',
  'auth.submitSignup',
  'auth.submitting',
  'auth.continueWithGoogle',
  'auth.or',
  'auth.switchToSignup',
  'auth.switchToLogin',
  'auth.closeAria',
  'auth.errorNameRequired',
  'auth.errorInvalidEmail',
  'auth.errorWeakPassword',
  'auth.errorInvalidCredentials',
  'auth.errorEmailInUse',
  'auth.errorPopupClosed',
  'auth.errorProviderDisabled',
  'auth.errorNetwork',
  'auth.errorGeneric',

  // MenuPage
  'menu.title',
  'menu.subtitle',
  'menu.empty',
  'menu.backToWelcome',
  'menu.kcal',
  'menu.viewDishAria',
  'menu.photoUnavailable',
  'menu.allCategories',
  'menu.todaysSpecial',
  'menu.todaysSpecialSubtitle',
  'menu.noDishesInCategory',
  'menu.categoriesAria',
  'badge.new',
  'badge.chefsPick',
  'badge.fasting',
  'badge.spicy',
  'badge.vegetarian',
  'hotelInfo.heading',
  'hotelInfo.hours',
  'hotelInfo.address',
  'hotelInfo.contact',
  'hotelInfo.directions',
  'hotelInfo.links',
  'hotelInfo.gallery',
  'hotelInfo.social.facebook',
  'hotelInfo.social.instagram',
  'hotelInfo.social.tiktok',
  'hotelInfo.social.telegram',
  'hotelInfo.social.whatsapp',

  // DishChoicePage + DishDetailHeader
  'choice.title',
  'choice.choosePrompt',
  'choice.ingredients',
  'choice.ingredientsSubtitle',
  'choice.benefits',
  'choice.benefitsSubtitle',
  'choice.caloriesTeaser',
  'choice.backToMenu',
  'choice.unavailableTitle',
  'choice.unavailableMessage',
  'choice.allergensTitle',
  'choice.galleryTitle',

  // IngredientsPage & ImageLightbox & DishDetailHeader
  'detail.backToChoice',
  'detail.zoomPhotoAria',
  'detail.closeLightboxAria',
  'ingredients.title',
  'ingredients.empty',

  // BenefitsPage & Customer Preview
  'benefits.title',
  'benefits.nutrition',
  'benefits.servingSize',
  'benefits.calories',
  'benefits.kcalUnit',
  'benefits.gramsUnit',
  'benefits.protein',
  'benefits.carbs',
  'benefits.fat',
  'benefits.fiber',
  'benefits.summaryTitle',
  'benefits.aspectsTitle',
  'benefits.levelOfFive',
  'benefits.avoidWith',
  'benefits.empty',
  'benefits.disclaimer',

  // AiAssistant
  'ai.defaultName',
  'ai.openAria',
  'ai.closeAria',
  'ai.clearChat',
  'ai.autoRead',
  'ai.inputPlaceholder',
  'ai.sendAria',
  'ai.micStartAria',
  'ai.micStopAria',
  'ai.listening',
  'ai.transcribing',
  'ai.thinking',
  'ai.playAria',
  'ai.stopAria',
  'ai.voiceFallbackNotice',
  'ai.ttsUnavailable',
  'ai.micDenied',
  'ai.micNotFound',
  'ai.micInsecure',
  'ai.micEmpty',
  'ai.errorNetwork',
  'ai.errorTooLong',
  'ai.errorRateLimit',
  'ai.suggestMenu1',
  'ai.suggestMenu2',
  'ai.suggestMenu3',
  'ai.suggestDish1',
  'ai.suggestDish2',
  'ai.suggestDish3',

  // Common, ErrorBoundary, DocumentHeadSync, AppShell & NotFoundPage
  'app.defaultTitle',
  'app.defaultDescription',
  'common.loading',
  'common.error',
  'common.errorHint',
  'common.empty',
  'common.retry',
  'common.offlineNotice',
  'common.skipToContent',
  'common.crashTitle',
  'notFound.title',
  'notFound.message',
  'notFound.goHome',
];

const ERROR_KEYS = new Set([
  'welcome.connectionNotice',
  'common.error',
  'common.errorHint',
  'common.crashTitle',
  'notFound.title',
  'notFound.message',
  'notFound.goHome',
  'choice.unavailableTitle',
  'choice.unavailableMessage',
  'ai.ttsUnavailable',
  'ai.micDenied',
  'ai.micNotFound',
  'ai.micInsecure',
  'ai.micEmpty',
]);

export function getUiTextGroup(key: string): Exclude<UiTextGroupId, 'all'> {
  if (
    ERROR_KEYS.has(key) ||
    key.startsWith('auth.error') ||
    key.startsWith('ai.error')
  ) {
    return 'errors';
  }
  if (key.startsWith('welcome.')) return 'welcome';
  if (
    key.startsWith('menu.') ||
    key.startsWith('badge.') ||
    key.startsWith('hotelInfo.')
  ) {
    return 'menu';
  }
  if (key.startsWith('choice.')) return 'choice';
  if (key.startsWith('ingredients.')) return 'ingredients';
  if (key.startsWith('benefits.')) return 'benefits';
  if (key.startsWith('ai.')) return 'ai';
  if (key.startsWith('auth.')) return 'auth';
  return 'common';
}

export function auditUiTextKeys(): {
  missingFromDefault: string[];
  unusedByCode: string[];
} {
  const defaultKeys = new Set(Object.keys(defaultUiText));
  const usedKeys = new Set<string>(APP_USED_UI_KEYS);

  const missingFromDefault = APP_USED_UI_KEYS.filter(
    (key) => !defaultKeys.has(key)
  );
  const unusedByCode = Object.keys(defaultUiText).filter(
    (key) => !usedKeys.has(key)
  );

  return { missingFromDefault, unusedByCode };
}
