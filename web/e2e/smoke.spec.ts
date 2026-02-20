import { test, expect } from '@playwright/test';

test.describe('PHR PWA smoke', () => {
  test('landing page loads and has links to login and register', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /PHR|Prontuário/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Entrar/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Cadastrar/i }).first()).toBeVisible();
  });

  test('navigating to login shows login page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Entrar/i }).first().click();
    await expect(page).toHaveURL(/\/auth\/login/);
    await expect(page.getByRole('heading', { name: /Entrar/i })).toBeVisible();
  });

  test('unauthenticated user visiting dashboard is redirected to login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('forgot password page is reachable', async ({ page }) => {
    await page.goto('/auth/forgot-password');
    await expect(page.getByRole('heading', { name: /esqueci|senha/i })).toBeVisible();
  });
});
