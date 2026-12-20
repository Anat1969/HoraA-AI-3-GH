// בדיקת מסירה: זרימה מלאה מול ענן מדומה בזיכרון, מכשיר שני, מצב צפייה, וצילומי מסך ב-1440 וב-390.
// הרצה: npm run build && npm run preview (ברקע) && npm run check
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const cloud = new Map();
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
let failed = 0;
const leaks = [];
const ok = (cond, name) => { console.log(`${cond ? 'עבר ' : 'נכשל'} ${name}`); if (!cond) failed++; };

async function device(browser, viewport) {
  const ctx = await browser.newContext({ viewport, locale: 'he-IL', deviceScaleFactor: 1 });
  // שער: שום בקשה לא מגיעה לענן האמיתי. נרשם ראשון, ולכן נתפס רק מה שאף דמה לא תפס.
  await ctx.route(/supabase\.co/, (r) => { leaks.push(r.request().url()); return r.abort(); });
  await ctx.route('**/ai-menu.js', (r) => r.fulfill({ path: path.join(__dirname, 'ai-menu.local.js'), contentType: 'application/javascript' }));
  await ctx.route('**/cover.js', (r) => r.fulfill({ path: path.join(__dirname, 'cover.local.js'), contentType: 'application/javascript' }));
  await ctx.route('**/functions/v1/horaa-upload', (r) => r.fulfill({ json: { path: `x/${Date.now()}.png`, token: 't' } }));
  await ctx.route('**/storage/v1/object/upload/**', (r) => r.fulfill({ json: { Key: 'ok' } }));
  await ctx.route('**/storage/v1/object/public/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await ctx.route(/thum\.io|mshots/, (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await ctx.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    const url = req.url();
    if (req.method() === 'GET') return route.fulfill({ json: [...cloud.values()] });
    const b = req.postDataJSON();
    if (url.includes('horaa_save')) {
      const prev = cloud.get(b.p_id);
      cloud.set(b.p_id, { id: b.p_id, kind: b.p_kind, parent_id: b.p_parent, position: b.p_position, data: b.p_data, deleted_at: prev ? prev.deleted_at : null });
    } else if (url.includes('horaa_remove')) {
      const prev = cloud.get(b.p_id);
      if (prev) prev.deleted_at = b.p_deleted ? new Date().toISOString() : null;
    }
    return route.fulfill({ json: {} });
  });
  await ctx.route('**/rest/v1/aoa_apps**', (r) => r.fulfill({ json: [] }));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors };
}

const noScrollX = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const noOverflow = (page) => page.evaluate(() => [...document.querySelectorAll('.row-t, .col-title, .present-title, .btn')].every((el) => el.scrollWidth <= el.clientWidth + 1 || getComputedStyle(el).textOverflow === 'ellipsis'));
const settle = (page) => page.waitForFunction(() => !document.querySelector('.save[data-state="saving"]'), null, { timeout: 8000 });

(async () => {
  const browser = await chromium.launch();
  const a = await device(browser, { width: 1440, height: 900 });
  const p = a.page;

  await p.goto(BASE);
  await p.waitForFunction(() => document.querySelector('app-cover')?.shadowRoot?.querySelectorAll('.haiku span').length === 3);
  ok(await p.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1), 'כריכה: מסך אחד בלי גלילה');
  ok(await p.evaluate(() => !!document.querySelector('app-cover').shadowRoot.querySelector('a[href="#/open"], [data-open]')), 'כריכה: כפתור פתיחה');
  await p.mouse.move(700, 880); await p.waitForTimeout(6000); await p.screenshot({ path: path.join(SHOTS, '1440-cover.png') });
  // סרטון ההיכרות בכריכה: קטן, ועם הגדלה
  ok((await p.locator('.intro-video video').count()) === 1, 'כריכה: סרטון היכרות קטן');
  await p.click('.intro-video [aria-label="הגדלת הסרטון"]');
  await p.waitForSelector('.dialog.viewer video');
  ok(true, 'הגדלה פותחת את הסרטון בחלון גדול');
  await p.keyboard.press('Escape');
  ok((await p.locator('.dialog.viewer').count()) === 0, 'Escape סוגר את הסרטון הגדול');
  await p.screenshot({ path: path.join(SHOTS, `${p.viewportSize().width}-cover-video.png`) });
  // סילבוס: כפתור בסרגל, מוצג בשלבים, והמסמך המקורי מצורף
  await p.goto(BASE + '/#/syllabus');
  await p.waitForSelector('.syl-head');
  ok((await p.locator('.tabs .tab', { hasText: 'סילבוס' }).count()) === 1, 'סילבוס: כפתור בסרגל הראשי');
  ok((await p.locator('.syl-meet[data-on="true"]').count()) === 0, 'סילבוס: נפתח בכותרת בלבד');
  for (let k = 0; k < 3; k++) await p.locator('.syl-ctl .primary').click();
  ok((await p.locator('.syl-meet[data-on="true"]').count()) === 2, 'סילבוס: "הבא" חושף מפגש אחר מפגש');
  await p.locator('.syl-ctl .btn', { hasText: 'הכול' }).click();
  ok((await p.locator('.syl-meet[data-on="true"]').count()) === 4, 'סילבוס: ארבעה מפגשים');
  ok((await p.locator('.syl-src[href="/syllabus-source.jpg"]').count()) === 1, 'סילבוס: המסמך המקורי מצורף');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'סילבוס: בלי גלילה אופקית');
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(SHOTS, `${p.viewportSize().width}-syllabus.png`), fullPage: true });
  await p.goto(BASE + '/#/open');
  await p.waitForSelector('.page-card');
  ok((await p.locator('.page-card').count()) === 4, 'פתיחה: מפת ארבעת הדפים');
  ok((await p.locator('input[type=file]').count()) === 0, 'פתיחה: אין העלאת קובץ');
  await p.goto(BASE + '/#/map');
  await p.waitForSelector('.empty .btn.primary');
  ok(await p.locator('ai-menu .logo').isVisible(), 'כפתור הלוגו בסרגל');
  ok(!(await p.locator('header >> text=העתקת קישור').first().isVisible().catch(() => false)), 'אין כפתורי פיתוח חופשיים בסרגל');
  ok((await p.locator('.col').count()) === 0, 'השלד נפתח ריק, בלי תוכן מומצא');
  await p.mouse.move(700, 880); await p.waitForTimeout(600); await p.screenshot({ path: path.join(SHOTS, '1440-empty.png') });

  await p.click('.empty .btn.primary');
  await p.fill('[aria-label="שם הנושא"]', 'בדיקה: נושא ראשון');
  await p.fill('[aria-label="על הנושא"]', 'בדיקה: שורה על הנושא');
  await p.click('.sheet.empty .btn.primary');
  await p.fill('.sheet.active [aria-label="שם החלק"]', 'בדיקה: חלק א');
  await p.fill('.sheet.active [aria-label="הרעיון"]', 'בדיקה: זה הרעיון של החלק הראשון.\nשורה שנייה של הרעיון.');
  await p.click('text=קישור להדגמה');
  // ענת מדביקה את הכתובת בשדה הראשון: זה חייב לעבוד.
  await p.fill('.sheet.active [aria-label="שם ההדגמה"]', 'example.com/demo');
  await p.keyboard.press('Tab');
  ok((await p.locator('.link a.link-addr').getAttribute('href')) === 'https://example.com/demo', 'כתובת שהודבקה בשדה השם הופכת לקישור');
  ok((await p.locator('.link a.thumb').getAttribute('href')) === 'https://example.com/demo', 'התמונה היא קישור לאפליקציה');
  await p.fill('.sheet.active [aria-label="שם ההדגמה"]', 'בדיקה: הדגמה');
  await p.keyboard.press('Tab');
  ok((await p.locator('.link a.link-addr').getAttribute('href')) === 'https://example.com/demo', 'שם להדגמה לא מוחק את הכתובת');
  ok((await p.locator('.index .rows > li:not(.tools-li) .tool-names a').first().getAttribute('href')) === 'https://example.com/demo', 'שם האפליקציה מופיע כקישור מתחת לחלק ברשימה');
  await p.waitForSelector('.link.has-thumb .thumb img', { timeout: 5000 });
  ok(true, 'לקישור יש תמונה של המסך הראשון');
  ok((await p.locator('.sheets input[type=file], .sheets .add >> text=קובץ').count()) === 0, 'בנושאים אין הוספת קובץ, רק קישורים להדגמה');
  await p.fill('.sheet.active [aria-label="טיפ חדש"]', 'בדיקה: טיפ ראשון');
  await p.keyboard.press('Enter');
  await p.fill('.sheet.active [aria-label="טיפ חדש"]', 'בדיקה: טיפ שני');
  await p.keyboard.press('Enter');
  ok((await p.locator('.tip-list .tip').count()) === 2, 'שני טיפים נוספו ב-Enter');

  await p.click('.index .add');
  await p.fill('.sheet.active [aria-label="שם החלק"]', 'בדיקה: חלק ב');
  await p.click('.index .add');
  await p.fill('.sheet.active [aria-label="שם החלק"]', 'בדיקה: חלק ג, עם שם ארוך במיוחד כדי לבדוק שהטקסט לא בורח מהמסגרת שלו');
  await p.click('.index [aria-label="החלק מוקדם יותר"] >> nth=2');
  const order = await p.locator('.index .row').allInnerTexts();
  ok(order[1].includes('חלק ג'), `חלק זז למעלה בסדר ${JSON.stringify(order)}`);
  await p.fill('.sheet.active [aria-label="כתובת ההדגמה"]', 'javascript:alert(1)').catch(() => {});
  await p.click('.index .row >> nth=0');
  await settle(p);
  ok(cloud.size === 4, `ארבעה פריטים נשמרו בענן (${cloud.size})`);
  ok(await noScrollX(p), 'מערך: בלי גלילה אופקית ב-1440');
  ok(await p.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1), 'מערך: בגודל המסך, בלי גלילת דף');
  await p.mouse.move(700, 880); await p.waitForTimeout(600); await p.screenshot({ path: path.join(SHOTS, '1440-work.png') });

  // סילבוס: שיוך נושא למפגש, ומעבר ממנו לנושא
  await p.click('.tabs .tab >> nth=1');
  await p.waitForSelector('.syl-head');
  await p.locator('.syl-ctl .btn', { hasText: 'הכול' }).click();
  await p.locator('.syl-meet >> nth=0').locator('.add').click();
  await p.locator('.syl-meet >> nth=0').locator('.topic-chip >> nth=0').click();
  await p.locator('.syl-meet >> nth=0').locator('.add').click();
  ok((await p.locator('.syl-meet >> nth=0').locator('.topic-chip').count()) === 1, 'סילבוס: נושא שויך למפגש 1');
  ok((await p.locator('.syl-meet >> nth=2').locator('.syl-topics').count()) === 0, 'סילבוס: אין שיוך במפגשים של דור');
  await p.screenshot({ path: path.join(SHOTS, '1440-syllabus-topics.png') });
  await p.locator('.syl-meet >> nth=0').locator('.topic-chip').click();
  await p.waitForSelector('.sheet');
  ok(/#\/l\//.test(await p.evaluate(() => location.hash)), 'סילבוס: לחיצה על נושא מובילה למערך שלו');
  await p.click('.tabs .tab >> nth=2');
  await p.waitForSelector('.columns .col');
  ok((await p.locator('.counts').innerText()).includes('בלי הדגמה'), 'המפה מחשבת מה חסר');
  await p.click('.columns .check >> nth=0');
  ok((await p.locator('.columns .check').nth(0).getAttribute('aria-checked')) === 'true', 'וי: עברנו על החלק');
  ok((await p.locator('.topic-progress').innerText()).trim() === '1/3', 'הנושא סופר כמה עברנו');
  await p.click('.columns [aria-label="החלק מאוחר יותר"] >> nth=0');
  ok((await p.locator('.columns .row').nth(1).innerText()).includes('חלק א'), 'חץ קטן במפה מזיז חלק');
  await p.click('.columns [aria-label="החלק מוקדם יותר"] >> nth=1');
  ok((await p.locator('.columns .row').nth(0).innerText()).includes('חלק א'), 'וחץ הפוך מחזיר אותו');
  ok(await noOverflow(p), 'מפה: טקסט לא בורח');
  await p.mouse.move(700, 880); await p.waitForTimeout(600); await p.screenshot({ path: path.join(SHOTS, '1440-map.png') });

  await p.click('.columns .row >> nth=0');
  await p.click('[aria-label="הקרנת החלק"]');
  await p.waitForSelector('.present-title');
  ok((await p.locator('.present-title').innerText()).includes('חלק א'), 'הקרנה נפתחת בחלק הנבחר');
  await p.mouse.move(700, 880); await p.waitForTimeout(600); await p.screenshot({ path: path.join(SHOTS, '1440-present.png') });
  await p.keyboard.press('ArrowLeft');
  await p.waitForFunction(() => document.querySelector('.present-count').textContent.startsWith('02'));
  ok(true, 'חץ שמאלה מעביר לחלק הבא');
  await p.keyboard.press('Escape');
  await p.waitForSelector('.sheet');

  await p.goto(BASE + '/#/open'); await p.waitForSelector('.page-card'); await p.mouse.move(700, 880); await p.waitForTimeout(500); await p.screenshot({ path: path.join(SHOTS, '1440-open.png') });
  await p.goBack(); await p.waitForSelector('.sheet');
  // מחיקה, ביטול, וסל המחזור
  await p.click('[aria-label="מחיקת החלק"]');
  ok((await p.locator('.sheet.fixed').count()) === 1 && (await p.locator('.sheet.fixed').innerText()).includes('כלים לאדריכל'), 'בסוף הנושא יש חלק קבוע: כלים לאדריכל');
  ok((await p.locator('.index .tools-row').count()) === 0, 'בלי כלים, השורה לא מופיעה ברשימת החלקים');
  await p.click('.sheet.fixed >> text=קישור להדגמה');
  await p.fill('.sheet.fixed [aria-label="שם ההדגמה"]', 'example.com/tool');
  await p.keyboard.press('Tab');
  await p.fill('.sheet.fixed [aria-label="שם ההדגמה"]', 'בדיקה: כלי');
  await p.keyboard.press('Tab');
  ok((await p.locator('.index .rows .tool-names').innerText()).includes('בדיקה: כלי'), 'כלים לאדריכל מופיע עם שאר החלקים, עם שם הכלי');
  // חץ למעלה על הכלי היחיד מעביר אותו לחלק שלפני, וחץ למטה מחזיר אותו.
  await p.click('.sheet.fixed .link .reorder button >> nth=0');
  ok((await p.locator('.sheet.fixed .link').count()) === 0 && (await p.locator('.sheets > .sheet:not(.fixed) >> nth=-1').locator('.link:not(.file)').count()) === 1, 'חץ מעביר הדגמה לחלק הקודם');
  await p.click('.sheets > .sheet:not(.fixed) >> nth=-1 >> .link:not(.file) .reorder button >> nth=1');
  ok((await p.locator('.sheet.fixed .link:not(.file)').count()) === 1, 'וחץ הפוך מחזיר אותה');
  await p.locator('.index').screenshot({ path: path.join(__dirname, 'shots', `${p.viewportSize().width}-tools.png`) });
  await p.click('.index .tools-row');
  ok((await p.locator('.sheet.fixed.active').count()) === 1, 'לחיצה ברשימה מובילה לכלים לאדריכל');
  ok((await p.locator('.index li:not(.tools-li) .row').count()) === 2, 'חלק נמחק מהרשימה');
  await p.click('.toast .btn');
  ok((await p.locator('.index li:not(.tools-li) .row').count()) === 3, 'ביטול מחזיר את החלק');
  await settle(p);

  // מכשיר שני ונקי רואה את מה שנשמר
  const b = await device(browser, { width: 390, height: 844 });
  await b.page.goto(BASE);
  await b.page.waitForFunction(() => document.querySelector('app-cover')?.shadowRoot?.querySelectorAll('.haiku span').length === 3);
  ok(await noScrollX(b.page), 'נייד, כריכה: בלי גלילה אופקית');
  await b.page.waitForTimeout(2500); await b.page.screenshot({ path: path.join(SHOTS, '390-cover.png'), fullPage: true });
  await b.page.goto(BASE + '/#/open');
  await b.page.waitForSelector('.page-card');
  ok(await noScrollX(b.page), 'נייד, פתיחה: בלי גלילה אופקית');
  await b.page.waitForTimeout(400); await b.page.screenshot({ path: path.join(SHOTS, '390-open.png'), fullPage: true });
  await b.page.goto(BASE + '/#/map');
  await b.page.waitForSelector('.columns .col');
  ok((await b.page.locator('.columns li:not(.tools-li) .row').count()) === 3, 'מכשיר שני רואה את שלושת החלקים');
  ok(await noScrollX(b.page), 'נייד, מפה: בלי גלילה אופקית');
  await b.page.waitForTimeout(600); await b.page.screenshot({ path: path.join(SHOTS, '390-map.png'), fullPage: true });
  await b.page.click('.columns .row >> nth=0');
  await b.page.waitForSelector('.sheet');
  ok(await noScrollX(b.page), 'נייד, מערך: בלי גלילה אופקית');
  await b.page.waitForTimeout(600); await b.page.screenshot({ path: path.join(SHOTS, '390-work.png'), fullPage: true });
  await b.page.click('[aria-label="הקרנת החלק"]');
  await b.page.waitForSelector('.present-title');
  ok(await noScrollX(b.page), 'נייד, הקרנה: בלי גלילה אופקית');
  await b.page.waitForTimeout(600); await b.page.screenshot({ path: path.join(SHOTS, '390-present.png'), fullPage: true });

  // קישור צפייה לסטודנטים
  const c = await device(browser, { width: 1440, height: 900 });
  await c.page.goto(`${BASE}/?view=1#/map`);
  await c.page.waitForSelector('.columns .col');
  await c.page.click('.columns .row >> nth=0');
  await c.page.waitForSelector('.sheet');
  ok((await c.page.locator('textarea, .add, input[type=file], [aria-label="מחיקת החלק"]').count()) === 0, 'מצב צפייה: בלי שדות ובלי כפתורי עריכה');
  await c.page.waitForTimeout(600); await c.page.screenshot({ path: path.join(SHOTS, '1440-view.png') });

  const errors = [...a.errors, ...b.errors, ...c.errors];
  ok(errors.length === 0, `בלי שגיאות בדפדפן ${errors.join(' | ')}`);
  await browser.close();
  ok(leaks.length === 0, `אף בקשה לא הגיעה לענן האמיתי ${leaks.slice(0, 3).join(' | ')}`);
  console.log(failed ? `נכשלו ${failed} בדיקות` : 'כל הבדיקות עברו');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
