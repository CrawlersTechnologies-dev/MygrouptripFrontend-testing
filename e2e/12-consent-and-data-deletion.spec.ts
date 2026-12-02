import { test, expect } from "@playwright/test";

/**
 * End-to-end tests for LocalStorage hygiene & Legal Compliance.
 * Verifies that mgt_cart and mgt_consent_settings are never stored in localStorage,
 * Privacy Policy storage disclosure table (#technologies-and-storage), and public /data-deletion route.
 */
test.describe("Storage Hygiene & Data Deletion Compliance", () => {
  test("STORAGE-001: mgt_cart, mgt_consent_settings, mgt_wishlist, and mgt_user_location are never stored in localStorage", async ({ page }) => {
    // Pre-seed legacy keys to verify proactive purging
    await page.addInitScript(() => {
      localStorage.setItem("mgt_user_location", JSON.stringify({ city: "LegacyBengaluru" }));
      localStorage.setItem("mgt_wishlist", JSON.stringify(["trip-1"]));
    });

    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const storage = await page.evaluate(() => ({
      cart: localStorage.getItem("mgt_cart"),
      consent: localStorage.getItem("mgt_consent_settings"),
      wishlist: localStorage.getItem("mgt_wishlist"),
      guestWishlist: localStorage.getItem("mgt_guest_wishlist"),
      userLocation: localStorage.getItem("mgt_user_location"),
    }));

    expect(storage.cart).toBeNull();
    expect(storage.consent).toBeNull();
    expect(storage.wishlist).toBeNull();
    expect(storage.guestWishlist).toBeNull();
    expect(storage.userLocation).toBeNull();
  });

  test("DELETION-001: /data-deletion serves public instruction page with canonical", async ({ page }) => {
    const response = await page.goto("/data-deletion");
    expect(response?.status()).toBe(200);

    await expect(page.locator("h1")).toContainText("Account & Data Deletion Instructions");
    await expect(page.getByText("Method 1: In-App Self-Service Deletion")).toBeVisible();
    await expect(page.getByText("Method 2: Manual Erasure Request")).toBeVisible();
    await expect(page.locator('a[href="mailto:support@mygrouptrip.in"]').first()).toBeVisible();

    // Verify canonical
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toBe("https://www.mygrouptrip.in/data-deletion");
  });

  test("PRIVACY-001: /privacy-policy serves privacy policy and data retention lifecycle", async ({ page }) => {
    await page.goto("/privacy-policy");

    await expect(page).toHaveTitle(/Privacy Policy/i);
    await expect(page.locator("h1")).toContainText("Privacy Policy");

    // Verify key sections are present
    await expect(page.getByRole("heading", { name: "1. Information You Provide to MyGroupTrip" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "13. How Long We Keep Information" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "14. Your Choices & Rights" })).toBeVisible();
    await expect(page.getByText("Request deletion of eligible information")).toBeVisible();
    await expect(page.getByText("Raise a privacy-related request or grievance")).toBeVisible();
    await expect(page.getByRole("heading", { name: "18. Contact & Privacy Requests" })).toBeVisible();
    await expect(page.locator('main a[href="/data-deletion"]').first()).toBeVisible();
  });
});
