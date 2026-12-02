import { test, expect, type Page } from '@playwright/test';
const USER = { user_id:'payment-review',name:'Payment Reviewer',email:'payment@example.invalid',role:'USER',account_status:'ACTIVE' };
async function setup(page:Page) {
 await page.addInitScript(()=>localStorage.setItem('mgt_token','mock-payment-token'));
 await page.route('**/api/**',route=>route.fulfill({status:200,contentType:'application/json',body:'[]'}));
 await page.route('**/api/auth/me',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({user:USER,permissions:['USER']})}));
}
async function cookies(page:Page) {
 const reject=page.getByRole('button',{name:'Reject optional',exact:true});
 await expect(reject).toBeVisible();
 await reject.click();
 await expect(reject).toHaveCount(0);
}
const eventBooking=(status:string,payment='pending')=>({booking_id:'event-booking-a',event_id:'event-a',event_title:'Sandbox Payment Event',ticket_name:'Review Pass',status,payment_status:payment,ticket_count:1,total_price:100,razorpay_order_id:'cashfree-order-a',qr_code_hash:'real-provider-ticket-qr',start_date:'2099-12-01'});
for (const state of ['pending','created','unknown','expired']) {
 test(`event ${state} does not display a confirmed pass or open a QR deep link`,async({page, isMobile})=>{
  await setup(page);
  await page.route('**/api/events/my-bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([eventBooking(state)])}));
  await page.goto('/user/events/my-tickets?booking_id=event-booking-a');await cookies(page);
  await expect(page.getByRole('heading',{name:'Sandbox Payment Event',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Pass',exact:true})).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  if(state==='pending' && isMobile) await page.screenshot({path:'/private/tmp/mgt-website-pending-mobile.png',fullPage:true});
 });
}
test('confirmed event with pending payment is not a paid pass',async({page})=>{
 await setup(page);await page.route('**/api/events/my-bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([eventBooking('confirmed')])}));
 await page.goto('/user/events/my-tickets');await cookies(page);
 await expect(page.getByText('Processing Payment',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Pass',exact:true})).toHaveCount(0);
});
test('confirmed paid event exposes only its stored QR',async({page})=>{
 await setup(page);await page.route('**/api/events/my-bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([eventBooking('confirmed','completed')])}));
 await page.goto('/user/events/my-tickets');await cookies(page);
 await page.getByRole('button',{name:'Pass',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await expect(page.getByText('HASH: real-provider-ticket-qr',{exact:false})).toBeVisible();
});
test('My Bookings shows a tour only after server confirmation',async({page})=>{
 await setup(page);
 let paid=false;let verified=0;let created=0;
 await page.route('**/api/tours/bookings/my',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{booking_id:'tour-booking-a',booking_reference:'MGT-REVIEW01',status:paid?'CONFIRMED':'PENDING_PAYMENT',payment_provider:'cashfree',provider_order_id:'cf-tour-a',provider_payment_id:paid?'cf-payment-a':null,paid_at:paid?'2026-10-26T00:00:00Z':null,payment_status:paid?'PAID':'PENDING',can_view_ticket:paid,total_price_inr:100,amount_received:paid?100:0,items:[{quantity:1,departure:{tour:{tour_id:'tour-a',title:'Sandbox Payment Tour',host:{display_name:'Review Agency'}},start_date:'2099-12-01'}}],tickets:paid?[{qr_code_hash:'tour-stored-qr'}]:[]}])}));
 await page.route('**/api/tours/bookings/tour-booking-a/verify',r=>{verified++;paid=true;return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({booking_id:'tour-booking-a',status:'CONFIRMED',payment_status:'PAID'})});});
 await page.route('**/api/**/checkout',r=>{created++;return r.abort();});
 await page.goto('/user/my-bookings');await cookies(page);
 await expect(page.getByTestId('booking-row')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Check payment status',exact:true})).toHaveCount(0);
 paid=true;
 await page.getByRole('button',{name:'Refresh',exact:true}).click();
 await expect(page.getByRole('button',{name:'View Boarding Pass',exact:true})).toBeEnabled();
 expect(created).toBe(0);expect(verified).toBe(0);
});

test('checking a pending event can recover a delayed successful payment',async({page})=>{
 await setup(page);let paid=false;let reconciled=0;let checkout=0;
 await page.route('**/api/events/my-bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([eventBooking(paid?'confirmed':'pending',paid?'completed':'pending')])}));
 await page.route('**/api/payments/reconcile/cashfree-order-a',r=>{reconciled++;paid=true;return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({status:'PAID',reconciled:true})});});
 await page.route('**/api/events/*/create-payment-order',r=>{checkout++;return r.abort();});
 await page.goto('/user/events/my-tickets');await cookies(page);
 await page.getByRole('button',{name:'Check payment status',exact:true}).click();
 await expect(page.getByRole('button',{name:'Pass',exact:true})).toBeVisible();
 expect(reconciled).toBe(1);expect(checkout).toBe(0);
});
test('pending refund cannot display an entry pass or offer another cancellation',async({page})=>{
 await setup(page);
 await page.route('**/api/events/my-bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{...eventBooking('confirmed','completed'),refund_status:'pending'}])}));
 await page.goto('/user/events/my-tickets?booking_id=event-booking-a');await cookies(page);
 await expect(page.getByText('Refund processing',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Pass',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Cancel Order',exact:true})).toHaveCount(0);
 await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('missing stored QR never generates a placeholder pass',async({page})=>{
 await setup(page);const qrRequests:string[]=[];
 page.on('request',req=>{if(req.url().includes('qrserver.com'))qrRequests.push(req.url());});
 await page.route('**/api/events/my-bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{...eventBooking('confirmed','completed'),qr_code_hash:null}])}));
 await page.goto('/user/events/my-tickets?booking_id=event-booking-a');await cookies(page);
 await expect(page.getByRole('button',{name:'Pass',exact:true})).toBeDisabled();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 expect(qrRequests).toEqual([]);
});
