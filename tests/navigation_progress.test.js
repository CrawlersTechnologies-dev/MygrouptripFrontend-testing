import { test } from "node:test";
import assert from "node:assert/strict";
import { beginNavigation, finishNavigation, getNavigationSnapshot, subscribeNavigation } from "../src/lib/navigationProgress.js";

test("navigation feedback ignores non-page actions, follows commits, and recovers from aborts", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  globalThis.window = { location: new URL("https://mygrouptrip.in/trips") };
  let notifications = 0;
  const unsubscribe = subscribeNavigation(() => notifications++);
  try {
    for (const url of ["/trips", "#details", "https://other.example/trips", "mailto:hello@example.com"]) {
      beginNavigation(url);
      assert.equal(getNavigationSnapshot(), false);
    }
    beginNavigation("/trips?category=trekking");
    assert.equal(getNavigationSnapshot(), true);
    finishNavigation("/trips");
    assert.equal(getNavigationSnapshot(), true, "old route must not clear a pending transition");
    finishNavigation("/trips?category=trekking");
    assert.equal(getNavigationSnapshot(), false);
    beginNavigation("/user");
    finishNavigation("/login");
    assert.equal(getNavigationSnapshot(), false, "auth redirects complete loading");
    beginNavigation("/about-us");
    t.mock.timers.tick(30000);
    assert.equal(getNavigationSnapshot(), false, "aborted navigation cannot leave feedback stuck");
    assert.equal(window.location.href, "https://mygrouptrip.in/trips", "feedback never changes the URL");
    assert.equal(notifications, 6);
  } finally { unsubscribe(); finishNavigation(); delete globalThis.window; }
});
