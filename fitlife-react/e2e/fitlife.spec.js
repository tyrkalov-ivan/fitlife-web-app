import { test, expect, request } from '@playwright/test';

const API = 'http://localhost:4000';

async function apiCtx() {
  return request.newContext({ baseURL: API });
}

async function getBookings() {
  const ctx = await apiCtx();
  const r = await ctx.get('/api/bookings');
  const list = await r.json();
  await ctx.dispose();
  return list;
}

/* вход считается завершённым только после редиректа по роли */
async function login(page, email, password) {
  await page.goto('/#/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Войти →' }).click();
  await expect(page).toHaveURL(/#\/(dashboard|trainer)/, { timeout: 15000 });
}

async function logout(page) {
  await page.getByRole('button', { name: 'Выйти из аккаунта' }).click();
  await expect(page.getByRole('link', { name: 'Войти' })).toBeVisible();
}

const actionCell = row => row.locator('td').last().locator('button, a');
const bookAction = row => actionCell(row).filter({ hasText: /Записаться/ }).first();
const bookedAction = row => actionCell(row).filter({ hasText: /Записано/ }).first();

/* карточка записи = .booking с кнопкой действия; строки истории кнопок не имеют */
const bookingCards = (page, title) =>
  page.locator('.booking', { hasText: title }).filter({ has: page.locator('button, a') });

async function assertBookable(row) {
  await expect(row).toBeVisible();
  if (!(await bookAction(row).count())) {
    const html = await row.innerHTML({ timeout: 3000 }).catch(() => '(строка исчезла)');
    throw new Error('В строке нет действия записи. HTML строки:\n' + html);
  }
}

async function openClasses(page) {
  await page.goto('/#/classes');
  await expect(page.locator('.classes-table tbody tr').first()).toBeVisible();
}

test.beforeEach(async () => {
  const ctx = await apiCtx();
  await ctx.post('/api/reset', { data: {} });
  await ctx.dispose();
});

test('главная и навигация работают', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Построй своё тело');
  await page.getByRole('link', { name: 'Занятия' }).first().click();
  await expect(page).toHaveURL(/#\/classes/);
  await expect(page.getByRole('heading', { name: 'Занятия клуба' })).toBeVisible();
});

test('фильтр по дате оставляет занятия пятницы', async ({ page }) => {
  await openClasses(page);
  await page.locator('#date').fill('2026-12-04');
  await expect(page.locator('.count-line')).toContainText('пятница: 3');
  await expect(page.locator('.classes-table tbody tr')).toHaveCount(3);
});

test('регистрация создаёт аккаунт и открывает кабинет', async ({ page }) => {
  await page.goto('/#/register');
  await page.locator('#fname').fill('Пётр');
  await page.locator('#lname').fill('Тестовый');
  await page.locator('#email').fill(`petr${Date.now()}@test.ru`);
  await page.locator('#password').fill('secret1');
  await page.getByRole('button', { name: 'Создать аккаунт →' }).click();
  await expect(page).toHaveURL(/#\/dashboard/);
  await expect(page.locator('.page-sub')).toContainText('С возвращением, Пётр');
});

test('бронирование и отмена записи в кабинете', async ({ page }) => {
  test.setTimeout(60000);
  await login(page, 'alexey@fitlife.com', 'fitlife123');
  await openClasses(page);

  const rows = page.locator('.classes-table tbody tr');
  let target = null, title = '';
  const total = await rows.count();
  for (let i = 0; i < total; i++) {
    const r = rows.nth(i);
    if (await bookAction(r).count()) {
      target = r;
      title = (await r.locator('th').first().innerText()).trim();
      break;
    }
  }
  expect(target, 'нет ни одного занятия с доступной записью').not.toBeNull();
  await assertBookable(target);

  const before = await getBookings();
  await bookAction(target).click();
  await expect(bookedAction(target)).toBeVisible();

  /* ждём, пока сервер сохранит запись, и запоминаем её настоящий id */
  let newId = '';
  await expect.poll(async () => {
    const fresh = (await getBookings()).find(b => b.title === title && !before.some(x => x.id === b.id));
    if (fresh) newId = fresh.id;
    return fresh ? 1 : 0;
  }, { timeout: 15000 }).toBe(1);

  await page.goto('/#/dashboard');
  const card = bookingCards(page, title).first();
  await expect(card).toBeVisible();

  const cancel = card.locator(
    'button[aria-label*="Отмен"], button[title*="Отмен"], a[aria-label*="Отмен"], a[title*="Отмен"],' +
    'button:has-text("Отменить"), a:has-text("Отменить"), button:has-text("✕"), button:has-text("×")'
  );
  if (await cancel.count()) await cancel.first().click();
  else await card.locator('button, a').last().click();

  /* сервер подтвердил удаление… */
  await expect.poll(async () => ((await getBookings()).some(b => b.id === newId) ? 1 : 0), { timeout: 15000 }).toBe(0);
  /* …и карточка записи исчезла (строка истории с тем же названием не считается) */
  await expect(bookingCards(page, title)).toHaveCount(0, { timeout: 15000 });
});

test('занятие тренера появляется у клиента и бронируется', async ({ page }) => {
  test.setTimeout(60000);
  await login(page, 'maxim@fitlife.com', 'trainer123');
  await expect(page).toHaveURL(/#\/trainer/);

  await page.locator('#new-type').selectOption({ label: 'Йога' });
  await page.locator('#new-hall').selectOption({ label: 'Зал йоги' });
  await page.locator('#new-date').fill('2027-01-08');
  await page.locator('#new-time').fill('09:00');
  await page.locator('#new-max').fill('8');
  await page.getByRole('button', { name: 'Создать занятие →' }).click();
  await expect(page.locator('.toast').first()).toContainText('создано');

  await expect.poll(async () => {
    const ctx = await apiCtx();
    const r = await ctx.get('/api/classes');
    const list = await r.json();
    await ctx.dispose();
    return list.filter(c => c.time === '09:00' && c.title === 'Йога').length;
  }, { timeout: 15000 }).toBeGreaterThan(0);

  await logout(page);
  await login(page, 'alexey@fitlife.com', 'fitlife123');
  await openClasses(page);

  const row = page.locator('.classes-table tbody tr', { hasText: '09:00' }).first();
  await expect(row).toContainText('Йога');
  await expect(row).toContainText('0/8');
  await assertBookable(row);

  await bookAction(row).click();
  await expect(bookedAction(row)).toBeVisible();
});

test('комментарий тренера виден в кабинете клиента', async ({ page }) => {
  const text = 'Проверка техники: добавляем вес на следующей неделе.';
  await login(page, 'maxim@fitlife.com', 'trainer123');
  await page.locator('#comment-client').fill('Алексей Морозов');
  await page.locator('#comment-text').fill(text);
  await page.getByRole('button', { name: 'Отправить комментарий →' }).click();
  await expect(page.locator('.toast').first()).toContainText('Комментарий отправлен');

  await logout(page);
  await login(page, 'alexey@fitlife.com', 'fitlife123');
  await expect(page.locator('.coach-message')).toContainText(text);
});

test('клиент не попадает в кабинет тренера', async ({ page }) => {
  await login(page, 'alexey@fitlife.com', 'fitlife123');
  await page.goto('/#/trainer');
  await expect(page).toHaveURL(/#\/dashboard/);
});

test('выход очищает сессию', async ({ page }) => {
  await login(page, 'alexey@fitlife.com', 'fitlife123');
  await expect(page.locator('.header-user-link')).toContainText('Алексей Морозов');
  await logout(page);
  await expect(page.getByRole('link', { name: 'Зарегистрироваться' })).toBeVisible();
});

test('сброс демо-данных возвращает на форму входа', async ({ page }) => {
  await login(page, 'alexey@fitlife.com', 'fitlife123');
  await page.getByRole('button', { name: 'Демо-данные' }).click();
  await page.getByRole('button', { name: 'Сбросить и выйти' }).click();
  await expect(page).toHaveURL(/#\/login/);
});