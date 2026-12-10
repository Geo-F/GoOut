"""GoOut V2 browser regression checks. Optional dependency: playwright.

Run: python tests/browser_smoke.py --browser chrome --artifacts <directory>
The demo itself needs no Python, server or installed dependencies.
"""
import argparse
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
V2 = ROOT / "v2"
FIXED = datetime(2026, 12, 10, 12, 5, tzinfo=timezone.utc)
KEY = "goout-demo-v2"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def run(browser, url, artifacts):
    checks, errors = [], []

    def mark(name):
        checks.append(name)
        print("PASS " + name, flush=True)

    def new_page(script=None, ticking=False):
        context = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        if script:
            context.add_init_script(script)
        page = context.new_page()
        page.set_default_timeout(10000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        if ticking:
            page.clock.install(time=FIXED)
        else:
            page.clock.set_fixed_time(FIXED)
        page.goto(url, wait_until="networkidle")
        expect(page.locator("#summary-title")).to_contain_text("Τώρα, 14:05")
        return page

    def stored(page):
        return page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)

    def nav(page, name):
        page.locator(f'.mobile-nav [data-page="{name}"]').click()
        expect(page.locator(f"#{name}-page")).to_be_visible()

    def filters(page, date="2026-12-11", time="14:00", area="all", budget="40"):
        page.locator("#open-filters").click()
        page.locator("#area").select_option(area)
        page.locator("#day").select_option(date)
        page.locator("#time").fill(time)
        page.locator("#budget").fill(budget)
        page.locator(".find-button").click()
        expect(page.locator("#filters-dialog")).not_to_be_visible()

    def ids(page):
        return page.locator("#results-grid .venue-card").evaluate_all("els => els.map(el => el.dataset.venue)")

    page = new_page()
    expect(page.locator("#summary-title")).to_contain_text("Τώρα, 14:05")
    assert "???" not in page.locator("body").inner_text()
    mark("fresh launch uses Athens now and valid Greek UI")
    page.locator("#open-filters").focus()
    page.keyboard.press("Enter")
    assert page.locator("#day option").count() == 7
    page.locator("#time").fill("10:00")
    page.keyboard.press("Escape")
    expect(page.locator("#filters-dialog")).not_to_be_visible()
    assert stored(page)["preferences"]["time"] == "14:05"
    expect(page.locator("#open-filters")).to_be_focused()
    mark("keyboard opens filters; Escape discards draft and returns focus")

    filters(page)
    friday = ids(page)
    assert "panokipos" not in friday
    page.locator("#sort-results").select_option("price")
    prices = page.locator("#results-grid .price").evaluate_all("els => els.map(el => parseInt(el.textContent))")
    assert prices == sorted(prices) and set(ids(page)) == set(friday)
    mark("price sorting retains eligible venues")
    filters(page, date="2026-12-12")
    assert "panokipos" in ids(page)
    mark("Saturday results differ from Friday using actual weekly schedules")
    before = stored(page)["preferences"]
    page.locator('[data-preset="bar"]').click()
    after = stored(page)["preferences"]
    assert all(before[key] == after[key] for key in ["date", "time", "area", "budget", "wanted", "sort"])
    page.locator('[data-preset="food"]').click()
    mark("activity changes preserve date, time, area, budget and preferences")

    ranking = page.locator("#results-grid .match-badge").all_text_contents()
    order = ids(page)
    page.locator('#results-grid [data-save="stasi"]').click()
    assert ids(page) == order and page.locator("#results-grid .match-badge").all_text_contents() == ranking
    assert stored(page)["favorites"] == ["stasi"] and stored(page)["feedback"] == {}
    page.locator('#results-grid .detail-button[data-detail="stasi"]').click()
    expect(page.locator("#dialog-title")).to_have_text("Στάση")
    page.locator('[data-feedback="like"]').click()
    expect(page.locator(".taste-tip")).to_be_visible()
    assert stored(page)["feedback"]["stasi"] == "like"
    mark("favorites are independent from feedback; first like shows guidance")
    page.locator('[data-action="view-taste"]').click()
    expect(page.locator("#taste-page")).to_be_visible()
    page.locator('.feedback-open[data-detail="stasi"]').click()
    expect(page.locator("#dialog-title")).to_have_text("Στάση")
    page.keyboard.press("Escape")
    expect(page.locator('.feedback-open[data-detail="stasi"]')).to_be_focused()
    mark("taste entries open venue details and restore keyboard focus")

    nav(page, "discover")
    page.locator("#save-search").click()
    page.locator("#search-name").fill("   ")
    page.locator('#save-search-form button[type="submit"]').click()
    assert page.locator("#search-name").evaluate("el => !el.validity.valid")
    page.locator("#close-save-search").click()
    page.locator("#save-search").click()
    assert page.locator("#search-name").evaluate("el => el.validity.valid")
    page.locator("#search-name").fill("Σαββατιάτικο φαγητό")
    page.locator('#save-search-form button[type="submit"]').click()
    assert len(stored(page)["savedSearches"]) == 1
    saved_id = stored(page)["savedSearches"][0]["id"]
    mark("saved query validation recovers after close/reopen and saves all filters")
    page.locator('[data-preset="coffee"]').click()
    nav(page, "saved")
    page.locator('[data-saved-tab="searches"]').click()
    page.locator(f'[data-apply-search="{saved_id}"]').click()
    expect(page.locator("#discover-page")).to_be_visible()
    assert stored(page)["preferences"]["required"] == ["food"]
    assert stored(page)["preferences"]["date"] == "2026-12-12"
    assert stored(page)["preferences"]["sort"] == "price"
    page.reload(wait_until="networkidle")
    assert stored(page)["favorites"] == ["stasi"] and stored(page)["feedback"]["stasi"] == "like"
    nav(page, "saved")
    page.locator('[data-saved-tab="searches"]').click()
    expect(page.locator(".saved-search h2")).to_have_text("Σαββατιάτικο φαγητό")
    page.locator(f'[data-delete-search="{saved_id}"]').click()
    assert stored(page)["savedSearches"] == []
    mark("saved queries reapply, persist through reload and delete")

    expired = {"id": "expired", "name": "Παλιά έξοδος", "preferences": {**before, "date": "2026-12-01", "timeMode": "fixed"}}
    page.evaluate("([key, search]) => { const s=JSON.parse(localStorage.getItem(key)); s.savedSearches=[search]; localStorage.setItem(key,JSON.stringify(s)); }", [KEY, expired])
    page.reload(wait_until="networkidle")
    nav(page, "saved")
    page.locator('[data-saved-tab="searches"]').click()
    page.locator('[data-apply-search="expired"]').click()
    expect(page.locator("#filter-notice")).to_be_visible()
    assert page.locator("#day").input_value() == ""
    page.locator(".find-button").click()
    expect(page.locator("#filters-dialog")).to_be_visible()
    page.locator("#day").select_option("2026-12-11")
    page.locator(".find-button").click()
    expect(page.locator("#discover-page")).to_be_visible()
    assert stored(page)["preferences"]["date"] == "2026-12-11"
    mark("expired saved search requires an explicit new date")

    filters(page, time="05:00", area="all", budget="10")
    expect(page.locator("#results-empty")).to_be_visible()
    assert page.locator(".excluded-venue").count() > 0 and not ids(page)
    mark("no-result state explains exclusions without relaxing hard constraints")
    page.context.close()

    legacy = {"preferences": {"day": "saturday", "time": "22:30", "area": "Κουκάκι", "budget": 40, "required": ["bar"], "wanted": ["live"], "music": "jazz"}, "favorites": ["nima", "missing"], "feedback": {"nima": "like"}}
    page = new_page("localStorage.setItem('goout-demo-v1'," + json.dumps(json.dumps(legacy)) + ");")
    migrated = stored(page)
    assert migrated["favorites"] == ["nima"] and migrated["feedback"] == {"nima": "like"}
    assert migrated["preferences"]["area"] == "Κουκάκι" and migrated["preferences"]["time"] == "14:05"
    assert migrated["preferences"]["timeMode"] == "now"
    mark("V1 migration keeps valid personal data and replaces the old sample time")
    page.context.close()

    page = new_page("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError')}});")
    page.locator('#results-grid [data-save="stasi"]').click()
    nav(page, "saved")
    assert page.locator('#saved-grid [data-venue="stasi"]').count() == 1
    nav(page, "discover")
    page.locator("#save-search").click()
    page.locator('#save-search-form button[type="submit"]').click()
    nav(page, "saved")
    page.locator('[data-saved-tab="searches"]').click()
    assert page.locator(".saved-search").count() == 1
    mark("favorites and saved queries work in memory when storage is denied")
    page.context.close()

    page = new_page(ticking=True)
    page.locator('#results-grid .detail-button[data-detail="stasi"]').focus()
    page.clock.fast_forward(60000)
    expect(page.locator("#summary-title")).to_contain_text("14:06")
    expect(page.locator('#results-grid .detail-button[data-detail="stasi"]')).to_be_focused()
    page.locator("#open-filters").click()
    page.locator("#time").fill("18:25")
    page.locator("#area").select_option("all")
    page.clock.fast_forward(60000)
    assert page.locator("#time").input_value() == "18:25" and page.locator("#area").input_value() == "all"
    page.locator("#use-now").click()
    assert page.locator("#time").input_value() == "14:07"
    page.locator(".find-button").click()
    assert stored(page)["preferences"]["timeMode"] == "now"
    mark("minute refresh updates now, preserves focus and does not overwrite draft filters")
    page.context.close()

    page = new_page()
    for width in [320, 390, 430, 1440]:
        page.set_viewport_size({"width": width, "height": 1080 if width == 1440 else 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator(".device-viewport").evaluate("el => el.scrollWidth <= el.clientWidth")
        page.locator("#open-filters").click()
        assert page.locator("#filters-dialog").evaluate("el => el.scrollWidth <= el.clientWidth")
        page.keyboard.press("Escape")
        page.locator(".hero h1").click()
        page.screenshot(path=str(artifacts / f"goout-v2-{width}.png"))
    # Capture the report preview from an actual fixed clock, not a hand-edited mockup.
    page.screenshot(path=str(ROOT / "docs/v2-preview.png"))
    page.locator("#open-filters").click()
    page.screenshot(path=str(artifacts / "goout-v2-filters.png"))
    page.keyboard.press("Escape")
    page.locator("img").evaluate_all("els => els.filter(e => !e.closest('[hidden]')).forEach(e => e.loading='eager')")
    page.wait_for_function("[...document.images].filter(e => !e.closest('[hidden]')).every(e => e.complete && e.naturalWidth > 0)")
    mark("320/390/430/1440 layouts and dialogs have no horizontal overflow; images load")
    page.context.close()

    context = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    page = context.new_page()
    page.clock.set_fixed_time(FIXED)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((V2 / "index.html").as_uri(), wait_until="load")
    expect(page.locator("#summary-title")).to_contain_text("Τώρα, 14:05")
    filters(page, date="2026-12-12")
    assert "panokipos" in ids(page)
    page.locator('#results-grid [data-save="stasi"]').click()
    page.reload(wait_until="load")
    nav(page, "saved")
    assert page.locator('#saved-grid [data-venue="stasi"]').count() == 1
    mark("direct v2/index.html launch supports filters and persistent favorites")
    context.close()
    assert not errors, errors
    mark("no uncaught browser errors across scenarios")
    return {"passed": len(checks), "checks": checks, "page_errors": errors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=["chrome", "msedge", "chromium"], default="chrome")
    parser.add_argument("--artifacts", type=Path, default=Path(".playwright-mcp/v2-checks"))
    args = parser.parse_args()
    args.artifacts.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            options = {"headless": True}
            if args.browser != "chromium":
                options["channel"] = args.browser
            browser = pw.chromium.launch(**options)
            try:
                report = run(browser, f"http://127.0.0.1:{server.server_port}/v2/index.html", args.artifacts)
                report["browser"] = args.browser
                (args.artifacts / f"browser-checks-{args.browser}.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
                print(json.dumps({"passed": report["passed"], "browser": args.browser}), flush=True)
            finally:
                browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
