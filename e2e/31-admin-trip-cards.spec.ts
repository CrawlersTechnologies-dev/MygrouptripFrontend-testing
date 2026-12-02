import { test, expect } from '@playwright/test';
test('tour cards distinguish archived copies and omit raw/irrelevant fields', async ({ page, isMobile }) => {
 await page.addInitScript(() => localStorage.setItem('mgt_token','mock-trip-admin'));
 await page.route('**/api/**', async route => {
  const url = new URL(route.request().url());
  if(url.pathname.endsWith('/auth/me')) return route.fulfill({json:{user_id:'admin',role:'ADMIN',admin_role:'SUPER_ADMIN',name:'Admin',email:'admin@example.invalid'}});
  if(url.pathname.endsWith('/admin/trips')) {
   const base = { name:'Royal Rajasthan Expedition', creator_type:'PROFESSIONAL', is_agency_trip:true, visibility:'public', start_location:'Delhi', destination:'Udaipur', travel_date:'2026-11-01T00:00:00.000Z',end_date:'2026-11-02T00:00:00.000Z', invite_code:null, leader:{name:'Operator'},_count:{} };
   const rows=[{...base,trip_id:'published',tour_id:'published',status:'active'},{...base,trip_id:'archived',tour_id:'archived',status:'archived'}];
   const status=url.searchParams.get('status');
   return route.fulfill({json:{trips:rows.filter(t=>!status||t.status===status),total:status?1:2,total_pages:1,counts:{total:2,planning:0,active:1,archived:1,completed:0,cancelled:0}}});
  }
  return route.fulfill({json:[]});
 });
 await page.goto('/admin/tour-packages');
 const cookie=page.getByRole('button',{name:'Reject optional',exact:true}); if(await cookie.isVisible()) await cookie.click();
 const titles=page.getByRole('heading',{name:'Royal Rajasthan Expedition',exact:true});
 await expect(titles).toHaveCount(1);
 await expect(page.getByText('Start date',{exact:true})).toBeVisible();
 await expect(page.getByText('End date',{exact:true})).toBeVisible();
 await expect(page.getByText('1 Nov 2026',{exact:true})).toBeVisible();
 await expect(page.getByText('2 Nov 2026',{exact:true})).toBeVisible();
 await expect(page.getByText('2026-11-01T00:00:00.000Z',{exact:true})).toHaveCount(0);
 await expect(page.getByText('Car',{exact:true})).toHaveCount(0);
 await expect(page.getByText('Code:',{exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Copy Invite Code'})).toHaveCount(0);
 await page.getByRole('button',{name:'archived',exact:true}).click();
 await expect(titles).toHaveCount(1);
 await expect(page.getByText('Archived',{exact:true}).last()).toBeVisible();
 await page.getByRole('button',{name:'all',exact:true}).click();
 await expect(titles).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:`/private/tmp/admin-tour-card-fixed-${isMobile?'mobile':'desktop'}.png`,fullPage:true});
});
