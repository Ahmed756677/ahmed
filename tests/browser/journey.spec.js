import { test, expect } from '@playwright/test';
import { controlProviders } from './providers.js';

// Hosted Linux runners draw WebGL on the CPU. Keep the 3D ground controls
// active there, but avoid continuously redrawing while the camera is idle.
const hosted = process.env.GITHUB_ACTIONS === 'true';

test('Suhail selects the browser language and offers eight destinations without a dismount option', async ({ page, context }, info) => {
  const traffic = await controlProviders(context);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // Exercise the illustrated route as well as 3D, even on a GPU-equipped host.
  const phone = info.project.name === 'phone';
  if (hosted && !phone) {
    test.setTimeout(125000);
    await page.setViewportSize({width:960,height:600});
    await page.emulateMedia({reducedMotion:'reduce'});
  }
  await page.addInitScript(phone => {
    if (phone) {
      Object.defineProperty(navigator, 'gpu', { value: undefined });
      Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined });
    } else {
      Object.defineProperty(navigator, 'languages', { value: ['fr-FR','en-GB','ar-SA'] });
    }
  }, phone);
  const root = phone ? 'http://127.0.0.1:4192/review/' : '/';
  // Only an explicit ground destination should open on the camel.
  await page.goto(root+'journey/#ahsa');
  await expect(page.locator('#journey-place')).toHaveText(phone ? 'الأحساء' : 'Al Ahsa', { timeout: hosted ? 40000 : 15000 });
  await expect(page.locator('html')).toHaveAttribute('lang', phone ? 'ar' : 'en');
  await expect(page.locator('html')).toHaveAttribute('dir', phone ? 'rtl' : 'ltr');
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#journey-ride')).toHaveCount(0);
  const path = page.locator('#journey-renderer');
  await expect(path).toHaveText(phone ? 'رسم ثنائي الأبعاد' : /^(WebGPU|WebGL 2)$/);
  await expect(page.locator('#journey-sound')).toHaveAccessibleName(phone ? 'اكتم الصوت' : 'Mute sound');
  await expect(page.locator('#loading')).toBeHidden();
  const run = page.getByRole('button', { name: phone ? 'جري' : 'Run', exact: true });
  const follow = page.locator('#journey-walk');
  await expect(run).toHaveAttribute('aria-pressed','false');
  if (phone) await run.tap();
  else await run.click();
  await expect(run).toHaveAttribute('aria-pressed','true');
  await expect(follow).toHaveAttribute('aria-pressed','false');
  await page.screenshot({ path: 'artifacts/preview/run-' + info.project.name + '.jpg', scale:'css', quality:88 });
  const initial = await page.locator('#journey-distance').innerText();
  if (phone) await follow.tap();
  else await page.keyboard.press('Space');
  await expect(follow).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#journey-distance')).not.toHaveText(initial);
  await follow.click();
  await page.locator('#journey-settings').click();
  const sky = page.locator('#journey-sky');
  await expect(sky).toHaveValue('cycle');
  await sky.selectOption(phone ? 'night' : 'day');
  await expect(sky).toHaveValue(phone ? 'night' : 'day');
  await page.locator('.settings-dialog .sheet-close').click();
  await page.locator('#journey-map').click();
  await expect(page.locator('.atlas-list button')).toHaveCount(8);
  const undiscovered = phone ? '، الاكتشافات ٠ من ٤' : ', 0 of 4 discoveries';
  await expect(page.locator('[data-place="eastern"]')).toHaveAccessibleName((phone ? 'الشرقية' : 'Eastern Province') + undiscovered);
  await expect(page.locator('[data-place="hail"]')).toHaveAccessibleName((phone ? 'حائل' : 'Hail') + undiscovered);
  await page.locator('[data-place="sea"]').click();
  await expect(page.locator('#journey-run')).toBeHidden();
  await page.locator('#journey-map').click();
  await page.locator('[data-place="jeddah"]').click();
  await expect(run).toHaveAttribute('aria-pressed','true');
  if (phone) await run.tap();
  else await run.press('Enter');
  await expect(run).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#journey-place')).toHaveText(phone ? 'جدة التاريخية' : 'Historic Jeddah');
  await expect(page.locator('#journey-distance')).toContainText(phone ? 'أضئ الفانوس' : 'Light the lantern');
  await expect(page).toHaveURL(/\/journey\/#jeddah$/);
  await expect(page.locator('#journey-stars')).toHaveAccessibleName(phone ? /٠ من ٨/ : '0 of 8 stars collected');
  expect(traffic.external).toEqual([]);
  expect(errors).toEqual([]);
});

test('Asir launches a playable night flight and a manual Al Ahsa landing', async ({page,context},info) => {
  test.setTimeout(hosted ? 130000 : 85000);
  const phone = info.project.name === 'phone';
  const traffic = await controlProviders(context);
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  page.on('console',m => {
    if (/Switching renderer|Renderer initialization failed/.test(m.text())) errors.push(m.text());
  });
  // An accelerated trip needs hundreds of frames. On hosted CPU graphics,
  // check the 3D flight separately, then drive the full route on Canvas.
  // Desktop machines outside Actions drive the entire course in 3D.
  if (hosted && !phone) {
    await test.step('Render the 3D falcon and night map before testing the course', async () => {
      const view = await context.newPage();
      view.on('pageerror', e => errors.push(e.message));
      try {
        await view.setViewportSize({width:800,height:450});
        await view.goto('/journey/');
        await expect(view.locator('#hud.in-flight')).toBeVisible({timeout:40000});
        await expect(view).toHaveURL(/\/journey\/#flight$/);
        await expect(view.locator('#loading')).toBeHidden({timeout:20000});
        await expect(view.locator('#journey-renderer')).toHaveText(/^(WebGPU|WebGL 2)$/);
        await expect(view.locator('#journey-sky')).toHaveValue('night');
        await view.screenshot({path:'artifacts/preview/flight-3d.jpg',quality:85});
      } finally { await view.close(); }
    });
  }
  await page.addInitScript(({phone,hosted})=>{
    // Fast-forward the frame clock only. Input, navigation, collisions, altitude,
    // render backend and the landing command still use the actual built game.
    const frame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => frame(time => cb(time*8));
    const itinerary = ['ahsa','eastern','najd','hail','alula','jeddah','sea'];
    if (phone || hosted) {
      Object.defineProperty(navigator,'gpu',{value:undefined});
      Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined});
    }
    if (phone) {
      itinerary.splice(1,1);
      itinerary.push('asir');
    } else Object.defineProperty(navigator,'languages',{value:['en-GB']});
    localStorage.setItem('suhail.stars.v2',JSON.stringify(itinerary));
  },{phone,hosted});
  await page.goto('/journey/#asir');
  await expect(page.locator('#loading')).toBeHidden({timeout:15000});
  const renderer = page.locator('#journey-renderer');
  await expect(renderer).toHaveText(phone ? 'رسم ثنائي الأبعاد' : hosted ? 'Canvas 2D' : /^(WebGPU|WebGL 2)$/);
  const originalRenderer = await renderer.textContent();
  const sky = page.locator('#journey-sky');
  await page.locator('#journey-settings').click();
  await sky.selectOption('day');
  await page.locator('.settings-dialog .sheet-close').click();
  await page.locator('#journey-run').click();
  const stick = page.locator('.trail-stick');
  const touch = phone && await context.newCDPSession(page);
  const fingerOn = async (element,id,dx=.5,dy=.5) => {
    const b=await element.boundingBox();
    return {id,x:b.x+b.width*dx,y:b.y+b.height*dy};
  };
  const press = points => touch.send('Input.dispatchTouchEvent',{
    type:points.length?'touchStart':'touchEnd',touchPoints:points
  });
  if (phone) {
    await press([await fingerOn(stick,0,.5,.1)]);
  } else {
    await page.locator('#journey-walk').click();
    await page.locator('#journey-action').click({timeout:11000});
  }
  await expect(page.locator('#hud')).toHaveClass(/in-flight/,{timeout:22000});
  if (phone) await press([]);
  await expect(page).toHaveURL(/#flight$/);
  await expect(sky).toHaveValue('night');
  await expect(sky).toBeDisabled();
  await expect(page.locator('#journey-walk')).toBeHidden();
  const assist = page.locator('#journey-assist');
  const boost = page.locator('#journey-boost');
  await expect(assist).toHaveAttribute('aria-pressed','false');
  if (phone) {
    await press([await fingerOn(stick,0,.75,.19),await fingerOn(boost,1)]);
  } else {
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    await page.keyboard.down('d');
  }
  await expect(boost).toHaveAttribute('aria-pressed','true',{timeout:7000});
  if (phone) await press([]);
  else for (const key of ['Shift','w','d']) await page.keyboard.up(key);
  await expect(boost).toHaveAttribute('aria-pressed','false');
  const camera = page.locator('#journey-camera');
  if (phone) await camera.tap();
  else await page.keyboard.press('c');
  await expect(camera).toHaveAccessibleName(phone?/قريبة/:/Close/);
  await page.locator('#journey-map').click();
  await expect(page.locator('#journey-air-map')).toBeVisible();
  await expect(page.locator('.air-index li')).toHaveCount(16);
  const paused = await page.locator('#journey-range').textContent();
  const shot = label => page.screenshot({
    path:'artifacts/preview/'+label+'-'+info.project.name+'.jpg',quality:90,scale:'css'
  });
  await shot('air-map');
  await expect(page.locator('#journey-range')).toHaveText(paused);
  await page.locator('.atlas-dialog .sheet-close').click();
  if (phone) await assist.tap();
  else await page.keyboard.press('r');
  await expect(assist).toHaveAttribute('aria-pressed','true');
  await camera.click();
  await expect(page.locator('#journey-place')).toHaveText(phone?'جدة التاريخية':'Historic Jeddah',{timeout:24000});
  await shot('air-coast');
  const land = page.locator('#journey-land');
  await expect(land).toBeEnabled({timeout:40000});
  await expect(land).toBeVisible();
  await expect(page.locator('#journey-place')).toHaveText(phone?'الأحساء':'Al Ahsa');
  await shot('air-oasis');
  if (phone) await land.tap();
  else await page.keyboard.press('e');
  await expect(page).toHaveURL(/#ahsa$/,{timeout:8500});
  await expect(page.locator('#journey-walk')).toBeVisible();
  await expect(sky).toHaveValue('day');
  await expect(sky).toBeEnabled();
  await expect(renderer).toHaveText(originalRenderer);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('suhail.stars.v2')));
  expect(saved).toHaveLength(phone?7:8);
  await page.locator('#journey-walk').click();
  await expect(page.locator('#journey-walk')).toHaveAttribute('aria-pressed','true');
  expect(errors).toEqual([]);
  expect(traffic.external).toEqual([]);
});
