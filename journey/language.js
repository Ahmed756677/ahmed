// Respect the browser's ordered preferences. A region, keyboard layout or
// time zone is not a language preference and never changes this choice.
export function selectLanguage(preferences = [], fallback = 'en') {
  for (const tag of [...preferences, fallback]) {
    const base = String(tag).trim().split(/[-_]/, 1)[0].toLowerCase();
    if (base === 'ar' || base === 'en') return base;
  }
  return 'en';
}

function preferredLanguage() {
  const browser = globalThis.navigator;
  return selectLanguage(browser?.languages ?? [], browser?.language);
}

export const language = preferredLanguage();
export const arabic = language === 'ar';
export const text = (english, arabicText) => arabic ? arabicText : english;
const numbers = new Intl.NumberFormat(arabic ? 'ar-SA-u-nu-arab' : 'en', {useGrouping:false});
export const formatNumber = number => numbers.format(number);

if (typeof document !== 'undefined') {
  document.documentElement.lang = language;
  document.documentElement.dir = arabic ? 'rtl' : 'ltr';
  document.title = text('Suhail · A journey through Saudi Arabia', 'سهيل · رحلة في السعودية');
  document.querySelector('meta[name="description"]').content = text(
    'Ride through eight landscapes, from the date gardens of Al Ahsa to the highlands of Asir.',
    'ارتحل مع سهيل بين ثماني محطات، من نخيل الأحساء إلى مرتفعات عسير.'
  );
  document.getElementById('load-title').textContent = text('Suhail', 'سهيل');
  document.getElementById('load-state').textContent = text('Preparing the trail…', 'نجهّز الدرب…');
  document.getElementById('world').setAttribute('aria-label', text(
    'Suhail. Ride your camel on land and sail at sea. Use W A S D or arrows to steer, E to interact, M for the map.',
    'سهيل. اركب الجمل على البر وأبحر بالقارب. استخدم الأسهم للتوجيه، وحرف E للتفاعل، وحرف M للخريطة.'
  ));
  window.addEventListener('languagechange', () => {
    if (preferredLanguage() !== language) location.reload();
  });
}
