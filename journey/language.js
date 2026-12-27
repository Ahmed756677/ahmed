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

export function worldLabel(flying) {
  return flying ? text(
    'Suhail. Fly with the falcon. A and D turn, W and S climb and dive. M opens the flight map.',
    'سهيل. حلّق مع الصقر. انعطف بمفتاحي A وD، واصعد أو انخفض بمفتاحي W وS. افتح خريطة الطيران بمفتاح M.'
  ) : text(
    'Suhail. Ride a camel on land and sail by boat at sea. Use W A S D or the arrow keys to steer. E interacts, J opens your quest journal and M opens the trail map.',
    'سهيل. اركب الجمل على البر وأبحر بالقارب. استخدم الأسهم للتوجيه، ومفتاح E للتفاعل، وJ لدفتر المهام، وM لخريطة الدرب.'
  );
}

if (typeof document !== 'undefined') {
  document.documentElement.lang = language;
  document.documentElement.dir = arabic ? 'rtl' : 'ltr';
  document.title = text('Suhail · A journey through Saudi Arabia', 'سهيل · رحلة في السعودية');
  document.querySelector('meta[name="description"]').content = text(
    'Fly with a falcon from Asir to Al Ahsa under the stars, or explore eight landscapes by camel and boat.',
    'حلّق مع الصقر تحت النجوم من عسير إلى الأحساء، أو اكتشف ثماني محطات على ظهر جمل وعلى متن قارب.'
  );

  const hash = window.location.hash;
  const flying = !hash || hash === '#arrival' || hash === '#flight';
  document.getElementById('load-title').textContent = text('Suhail', 'سهيل');
  document.getElementById('load-state').textContent = flying ?
    text('Preparing the night flight…', 'نجهّز الرحلة الليلية…') : text('Preparing the trail…', 'نجهّز الدرب…');
  document.getElementById('world').setAttribute('aria-label', worldLabel(flying));

  window.addEventListener('languagechange', () => {
    if (preferredLanguage() !== language) location.reload();
  });
}
