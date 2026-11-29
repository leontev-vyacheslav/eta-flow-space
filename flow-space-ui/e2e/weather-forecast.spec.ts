import { test, expect, devices, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { WeatherForecastModel } from '../src/models/weather-forecast-model';
import { collectPageErrors, signIn } from './helpers';

const dashboardPath = '/#/spring2-boiler-room/device/9';
const evidence = resolve('../.previews/2026-11-29-weather-compact-list');
const firstTime = Date.parse('2026-11-29T09:00:00Z') / 1000;

function forecastFixture(objectLocationId: number, version = 0, stale = false): WeatherForecastModel {
    return {
        objectLocationId, fetchedAt: '2026-11-29T08:00:00.000Z', stale,
        data: {
            cod: '200', cnt: 40, city: { timezone: 10800 },
            list: Array.from({ length: 40 }, (_, index) => ({
                dt: firstTime + index * 10800,
                dt_txt: new Date((firstTime + index * 10800) * 1000).toISOString(),
                main: { temp: (index === 1 ? 0 : -4) + version, feels_like: -8 + version, humidity: index === 1 ? 0 : 83, pressure: 1012 },
                weather: [{ id: index % 3 === 0 ? 601 : index % 3 === 1 ? 800 : 801, icon: index % 2 === 0 ? '13d' : '01n', description: index % 3 === 0 ? 'небольшой снег' : index % 3 === 1 ? 'ясно' : 'небольшая облачность' }],
                wind: { speed: index === 1 ? 0 : 4.4, deg: 315, gust: 7.5 },
                pop: index === 1 ? 0 : 0.7,
                ...(index % 3 === 0 ? { snow: { '3h': 0.3 } } : {})
            }))
        }
    };
}

async function openForecast(page: Page, touch: boolean) {
    const button = page.locator('.main-menu').last().getByRole('menuitem').last();
    await button.click();
    const menu = page.locator('.main-menu-popup.dx-overlay-content:visible > .dx-submenu');
    await expect(menu.locator('..')).toHaveCSS('opacity', '1');
    const item = menu.getByText('Прогноз погоды', { exact: true });
    if (touch) { await item.tap(); } else { await item.click(); }
    const dialog = page.getByRole('dialog').filter({ hasText: 'Прогноз погоды' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS('opacity', '1');
    await expect.poll(() => dialog.evaluate(element => {
        const transform = getComputedStyle(element).transform;
        return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
    })).toBe(1);
    return dialog;
}

for (const scenario of [
    { name: 'desktop', viewport: { width: 1400, height: 900 }, touch: false },
    { name: 'phone', viewport: { width: 390, height: 844 }, touch: true },
    { name: 'small-phone', viewport: { width: 320, height: 568 }, touch: true },
]) {
    test.describe(scenario.name, () => {
        test.use({ viewport: scenario.viewport, timezoneId: 'America/New_York', ...(scenario.touch ? { hasTouch: true, isMobile: true, userAgent: devices['Pixel 7'].userAgent } : {}) });

        test('compact forecast supports dates, details, refresh and scrolling', async ({ page }, testInfo) => {
            test.setTimeout(120_000);
            mkdirSync(evidence, { recursive: true });
            const errors = collectPageErrors(page);
            const requests: { objectLocationId: number; authenticated: boolean }[] = [];
            let mode: 'success' | 'delayed' | 'error' | 'empty' | 'partial' | 'stale' = scenario.touch ? 'success' : 'delayed';
            let version = 0;
            let finishPending: (() => Promise<void>) | undefined;
            let signedIn = false;
            let expectedFailures = 0;
            let deviceLocationId: number | undefined;
            page.on('response', async response => {
                if (new URL(response.url()).pathname === '/api/devices/9' && response.status() === 200) {
                    deviceLocationId = (await response.json()).objectLocation?.id;
                }
            });
            await page.clock.setFixedTime(new Date('2026-11-29T08:00:00Z'));
            const cors = { 'access-control-allow-origin': 'http://localhost:3000', 'access-control-allow-headers': 'authorization,content-type,accept', 'access-control-allow-methods': 'GET,OPTIONS' };
            await page.route(url => url.pathname === '/api/weather/forecast', async route => {
                if (route.request().method() === 'OPTIONS') {
                    await route.fulfill({ status: 204, headers: cors });
                    return;
                }
                const id = Number(new URL(route.request().url()).searchParams.get('objectLocationId'));
                requests.push({ objectLocationId: id, authenticated: Boolean(route.request().headers().authorization?.startsWith('Bearer ')) });
                if (mode === 'error') {
                    expectedFailures++;
                    await route.fulfill({ status: 503, headers: cors, json: { message: 'Forecast unavailable in the test fixture' } });
                    return;
                }
                const payload = forecastFixture(id, version, mode === 'stale');
                if (mode === 'empty') {
                    payload.data.list = [];
                } else if (mode === 'partial') {
                    payload.data.list = [{ dt: firstTime, dt_txt: '', main: { temp: 0 } }];
                }
                const respond = () => route.fulfill({ status: 200, headers: cors, json: payload });
                if (mode === 'delayed') {
                    finishPending = respond;
                } else {
                    await respond();
                }
            });

            try {
                try { await signIn(page); signedIn = true; } catch { throw new Error('The configured viewing account could not sign in.'); }
                await page.goto(dashboardPath);
                await expect(page.locator('svg [data-state]').first()).toBeVisible({ timeout: 30_000 });
                let dialog = await openForecast(page, scenario.touch);
                const content = dialog.locator('.weather-forecast-content');
                if (!scenario.touch) {
                    await expect(content.getByText('Загрузка прогноза...')).toBeVisible();
                    await expect.poll(() => Boolean(finishPending)).toBe(true);
                    await finishPending!();
                    mode = 'success';
                }
                const days = dialog.locator('.weather-forecast-day');
                const rows = dialog.locator('.weather-forecast-item');
                await expect(rows).toHaveCount(4);
                await expect(days).toHaveCount(6);
                await expect(days.first()).toHaveAttribute('aria-pressed', 'true');
                await expect(rows.first().locator('time')).toHaveText('12:00');
                await expect(dialog.locator('.weather-forecast-metadata')).toContainText('UTC+3');
                await expect(rows.nth(1).locator('.weather-forecast-temperature')).toHaveText('0°');
                await expect(rows.nth(1)).toContainText('штиль');
                await expect(rows.nth(1)).toContainText('Осадки: 0% · 0 мм');
                await expect.poll(() => deviceLocationId).toBeGreaterThan(0);
                expect(requests[0]).toEqual({ objectLocationId: deviceLocationId, authenticated: true });
                const firstButton = rows.first().getByRole('button');
                if (scenario.touch) { await firstButton.tap(); } else { await firstButton.focus(); await page.keyboard.press('Enter'); }
                await expect(firstButton).toHaveAttribute('aria-expanded', 'true');
                await expect(rows.first().locator('.weather-forecast-details')).toBeVisible();
                await expect(rows.first().locator('.weather-forecast-details')).toContainText('1012 гПа');
                await expect(page.locator('.dx-toast-wrapper .dx-overlay-content:visible')).toHaveCount(0);
                await page.screenshot({ path: resolve(evidence, `${scenario.name}.png`) });
                await dialog.screenshot({ path: resolve(evidence, `${scenario.name}-dialog.png`) });

                await days.nth(1).click();
                await expect(rows).toHaveCount(8);
                await expect(rows.first().locator('time')).toHaveText('00:00');
                const scroller = dialog.locator('.weather-forecast-list .dx-scrollable-container');
                if (scenario.touch) {
                    const bounds = (await scroller.boundingBox())!;
                    const cdp = await page.context().newCDPSession(page);
                    const x = bounds.x + bounds.width / 2;
                    const startY = bounds.y + bounds.height * 0.8;
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: startY }] });
                    for (let step = 1; step <= 12; step++) {
                        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: startY - bounds.height * 0.6 * step / 12 }] });
                        await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
                    }
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                    await cdp.detach();
                } else {
                    await scroller.hover();
                    await page.mouse.wheel(0, 600);
                }
                await expect.poll(() => scroller.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
                await days.first().click();
                await expect(rows).toHaveCount(4);
                await expect.poll(() => dialog.locator('.weather-forecast-list .dx-scrollable-container').evaluate(element => element.scrollTop)).toBe(0);

                const refresh = async () => {
                    await dialog.locator('.dx-popup-title .main-menu').first().getByRole('menuitem').click();
                    const menu = page.locator('.main-menu-popup.dx-overlay-content:visible > .dx-submenu');
                    await expect(menu.locator('..')).toHaveCSS('opacity', '1');
                    await menu.getByText('Обновить...', { exact: true }).click();
                    await expect(menu).toBeHidden();
                };
                await rows.first().getByRole('button').click();
                version = 1;
                const beforeRefresh = requests.length;
                await refresh();
                await expect(content).toHaveAttribute('aria-busy', 'false');
                await expect(rows.first().locator('.weather-forecast-temperature')).toHaveText('−3°');
                await expect(rows.first().getByRole('button')).toHaveAttribute('aria-expanded', 'true');
                expect(requests).toHaveLength(beforeRefresh + 1);

                if (!scenario.touch) {
                    const rect = (await dialog.boundingBox())!;
                    const handle = (await dialog.locator('.dx-resizable-handle-right').boundingBox())!;
                    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
                    await page.mouse.down();
                    await page.mouse.move(handle.x + handle.width / 2 + 140, handle.y + handle.height / 2, { steps: 12 });
                    await page.mouse.up();
                    await expect.poll(async () => (await dialog.boundingBox())!.width).toBeCloseTo(rect.width + 140, 0);
                    await expect(rows).toHaveCount(4);
                    mode = 'delayed'; finishPending = undefined;
                    await refresh();
                    await expect(content).toHaveAttribute('aria-busy', 'true');
                    await expect(rows.first().locator('.weather-forecast-temperature')).toHaveText('−3°');
                    await expect.poll(() => Boolean(finishPending)).toBe(true);
                    await finishPending!(); mode = 'success';
                    await expect(content).toHaveAttribute('aria-busy', 'false');
                    expect(errors).toEqual([]);

                    mode = 'error';
                    await refresh();
                    await expect(dialog.getByRole('alert')).toContainText('Показаны ранее полученные данные');
                    await expect(rows).toHaveCount(4);
                    mode = 'success'; version = 2;
                    await dialog.getByRole('button', { name: 'Повторить', exact: true }).click();
                    await expect(dialog.getByRole('alert')).toHaveCount(0);
                    await expect(rows.first().locator('.weather-forecast-temperature')).toHaveText('−2°');
                    await dialog.locator('.dx-popup-title .main-menu').last().getByRole('menuitem').click();
                    await expect(page.locator('#weather-forecast-dialog-root')).toHaveCount(0);
                    mode = 'error';
                    dialog = await openForecast(page, false);
                    await expect(dialog.getByRole('alert')).toContainText('Не удалось получить');
                    mode = 'empty';
                    await dialog.getByRole('button', { name: 'Повторить', exact: true }).click();
                    await expect(dialog.getByText('Прогноз пока отсутствует.')).toBeVisible();
                    mode = 'partial';
                    await refresh();
                    await expect(rows).toHaveCount(1);
                    await expect(rows.first()).toContainText('Нет данных о погоде');
                    await rows.first().getByRole('button').click();
                    await expect(rows.first().locator('dd')).toHaveText(['—', '—', '—']);
                    await expect(dialog).not.toContainText(/undefined|NaN/);
                    mode = 'stale';
                    await refresh();
                    await expect(dialog.getByRole('status')).toContainText('Данные устарели');
                    await page.screenshot({ path: resolve(evidence, 'desktop-stale.png') });
                }

                const bounds = (await dialog.boundingBox())!;
                const footer = (await dialog.locator('.weather-forecast-footer').boundingBox())!;
                expect(footer.y + footer.height).toBeLessThan(bounds.y + bounds.height);
                expect(bounds.x).toBeGreaterThanOrEqual(0);
                expect(bounds.y).toBeGreaterThanOrEqual(0);
                expect(bounds.x + bounds.width).toBeLessThanOrEqual(scenario.viewport.width);
                expect(await dialog.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(false);
                // Deliberate forecast 503 responses may produce Chromium resource errors.
                expect(errors.filter(message => !message.includes('503'))).toEqual([]);
                expect(errors.length).toBeLessThanOrEqual(expectedFailures);
                const verification = JSON.stringify({ scenario: scenario.name, fixtureForecast: true, requests, expectedFailures, errors, bounds }, null, 2);
                writeFileSync(resolve(evidence, `${scenario.name}-check.json`), verification + '\n');
                await testInfo.attach('forecast-verification', { body: verification, contentType: 'application/json' });
                await dialog.locator('.dx-popup-title .main-menu').last().getByRole('menuitem').click();
                await expect(page.locator('#weather-forecast-dialog-root')).toHaveCount(0);
            } finally {
                if (signedIn) {
                    await page.goto('/#/logout');
                    await expect(page.locator('input[type=password]')).toBeVisible();
                }
            }
        });
    });
}
