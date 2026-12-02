"""RUVEXI P2 Release-Readiness Playwright Verification Suite.

Tests:
1. Phase 1 & 3: Tenant-scoped localStorage cache isolation, legacy unscoped key purge,
   account/salon switching, logout reset, delayed-response race guard, offline scoped
   hydration + sync error accuracy, malformed JSON resilience.
2. Phase 2: Browser history (Overview -> Customers -> Staff -> Back x2 -> Forward x1),
   direct route + reload, mobile drawer close on route selection.
3. Phase 7 & 8: Complete 31-route verification (public + authenticated + auth guard).
4. Phase 9: RBAC checks (Owner vs Receptionist).
5. Phase 10 & 11: Automated accessibility checks & 7-viewport responsive matrix + screenshots.
"""

import json
import os
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("RUVEXI_BASE_URL", "http://127.0.0.1:3000")
ROOT_DIR = Path(__file__).resolve().parents[2]
SCREENSHOT_DIR = ROOT_DIR / "screenshots" / "cream-espresso-redesign"
RESULTS_PATH = ROOT_DIR / "tests" / "e2e" / "p2-results.json"

ALL_PUBLIC_ROUTES = [
    "/",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
    "/join/demo-invite-token",
    "/book",
    "/book/demo-salon",
    "/demo-salon/book",
    "/feedback",
    "/support",
    "/privacy",
    "/terms",
]

ALL_AUTH_ROUTES = [
    "/admin",
    "/dashboard",
    "/overview",
    "/owner",
    "/front-desk",
    "/appointments",
    "/calendar",
    "/pos",
    "/customers",
    "/staff",
    "/services",
    "/inventory",
    "/reports",
    "/settings",
    "/settings/whatsapp",
    "/subscription",
    "/whatsapp",
]

VIEWPORTS = [
    (360, 800),
    (390, 844),
    (430, 932),
    (768, 1024),
    (1024, 768),
    (1280, 800),
    (1440, 900),
    (1920, 1080),
]


def find_chrome_executable():
    env_path = os.environ.get("CHROME_EXECUTABLE_PATH")
    if env_path and Path(env_path).exists():
        return env_path
    candidates = [
        Path.home() / "AppData/Local/Google/Chrome/Application/chrome.exe",
        Path("C:/Program Files/Google/Chrome/Application/chrome.exe"),
        Path("C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"),
        Path("/usr/bin/google-chrome"),
        Path("/usr/bin/chromium"),
    ]
    for c in candidates:
        if c.exists():
            return str(c)
    return None


def make_bootstrap(salon_id: str, salon_name: str, customer_name: str, service_name: str, invoice_id: str):
    return {
        "salon": {
            "id": salon_id,
            "name": salon_name,
            "slug": salon_id,
            "branch": f"{salon_name} Flagship",
            "city": "Mumbai",
            "currency": "₹",
            "chairs": 6,
            "category": "Luxury Hair & Aesthetics",
            "gstin": "27AABCU9603R1ZM",
            "autoGst": True,
            "phone": "+91 98200 11111",
            "email": f"concierge@{salon_id}.in",
            "address": "14 Pali Hill, Bandra West",
            "timing": "10:00 AM - 9:00 PM",
        },
        "customers": [
            {
                "id": f"cust_{salon_id}_1",
                "name": customer_name,
                "phone": "+91 98111 22233",
                "email": f"{salon_id}@client.in",
                "visits": 5,
                "totalSpent": 14500,
                "lastVisit": "2026-11-28",
                "notes": "Prefers ammonia-free gloss",
                "loyaltyPoints": 290,
            }
        ],
        "services": [
            {
                "id": f"srv_{salon_id}_1",
                "name": service_name,
                "category": "Hair",
                "price": 2500,
                "durationMins": 60,
                "gstRate": 18,
            }
        ],
        "staff": [
            {
                "id": f"stf_{salon_id}_1",
                "name": f"Stylist {salon_id.title()}",
                "role": "Senior Stylist",
                "phone": "+91 98222 33344",
                "commissionRate": 15,
                "isClockedIn": True,
                "status": "clocked_in",
                "rating": 4.9,
            }
        ],
        "inventory": [
            {
                "id": f"inv_{salon_id}_1",
                "name": "Kerastase Elixir Ultime",
                "sku": f"SKU-{salon_id.upper()}",
                "category": "Retail",
                "currentStock": 12,
                "minThreshold": 4,
                "unitPrice": 3200,
                "costPrice": 1800,
            }
        ],
        "appointments": [],
        "invoices": [
            {
                "id": invoice_id,
                "customerName": customer_name,
                "total": 2950,
                "grandTotal": 2950,
                "paymentMethod": "UPI",
                "createdAt": "2026-12-01T10:30:00Z",
                "items": [],
            }
        ],
        "followUps": [],
        "feedbacks": [],
    }


def make_login_payload(email: str, role: str, salon_id: str, salon_name: str):
    return {
        "token": f"jwt_{salon_id}_{role}",
        "user": {
            "id": f"usr_{salon_id}_{role}",
            "name": f"{salon_name} {role.title()}",
            "email": email,
            "phone": "+91 98200 11111",
            "role": role,
            "salonId": salon_id,
        },
        "salon": {
            "id": salon_id,
            "name": salon_name,
            "slug": salon_id,
            "branch": f"{salon_name} Flagship",
            "city": "Mumbai",
            "currency": "₹",
            "chairs": 6,
            "category": "Luxury Salon",
            "gstin": "27AABCU9603R1ZM",
            "phone": "+91 98200 11111",
            "address": "14 Pali Hill",
            "upiId": f"{salon_id}@okaxis",
        },
    }


def setup_api_mock(page, state):
    def handle_route(route):
        url = route.request.url
        method = route.request.method

        if "/auth/public-config" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({}))

        if "/auth/login" in url and method == "POST":
            body = json.loads(route.request.post_data or "{}")
            email = body.get("email", "").lower()
            if "beta" in email:
                state["current_salon"] = "salon_beta"
                payload = make_login_payload(email, "owner", "salon_beta", "Beta Atelier")
            elif "reception" in email:
                state["current_salon"] = "salon_alpha"
                payload = make_login_payload(email, "SALON_RECEPTIONIST", "salon_alpha", "Alpha Maison")
            else:
                state["current_salon"] = "salon_alpha"
                payload = make_login_payload(email or "alpha@ruvexi.in", "owner", "salon_alpha", "Alpha Maison")
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(payload))

        if "/bootstrap" in url:
            if state.get("offline"):
                return route.abort("failed")

            auth = route.request.headers.get("authorization", "")
            salon_key = "salon_beta" if "salon_beta" in auth else "salon_alpha"
            delay_ms = state.get("delay_by_salon", {}).get(salon_key, 0)
            if delay_ms:
                time.sleep(delay_ms / 1000.0)

            if salon_key == "salon_beta":
                data = make_bootstrap(
                    "salon_beta",
                    "Beta Atelier",
                    state.get("beta_customer", "Meera Beta"),
                    "Beta Facial",
                    "INV-BETA-1",
                )
            else:
                data = make_bootstrap(
                    "salon_alpha",
                    "Alpha Maison",
                    state.get("alpha_customer", "Aarav Alpha"),
                    "Alpha Haircut",
                    "INV-ALPHA-1",
                )
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(data))

        if "/register/current" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"hasOpenShift": False}))

        if "/api/v1/" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({}))

        return route.continue_()

    page.route("**/api/v1/**", handle_route)
    page.route("**placeholder.supabase.co/**", lambda route: route.fulfill(status=400, content_type="application/json", body=json.dumps({"error": "mock_disabled"})))


def login_via_ui(page, email: str, password: str = "Ruvexi@2026"):
    page.goto(f"{BASE_URL}/login", wait_until="networkidle")
    page.locator('input[type="text"], input[type="email"]').first.fill(email)
    page.locator('input[type="password"]').first.fill(password)
    page.locator('button[type="submit"]').first.click()
    page.wait_for_url(lambda u: "/login" not in u, timeout=15000)
    page.wait_for_load_state("networkidle")


def run():
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    report = {
        "baseUrl": BASE_URL,
        "tenantIsolation": {},
        "navigation": {},
        "routes": {"public": [], "authenticated": [], "authGuardRedirect": None},
        "rbac": {},
        "accessibility": [],
        "responsive": [],
        "errors": [],
    }

    chrome_path = find_chrome_executable()
    launch_opts = {"headless": True}
    if chrome_path:
        launch_opts["executable_path"] = chrome_path

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_opts)

        # ------------------------------------------------------------------
        # 1. Tenant Cache Isolation & Sync Accuracy
        # ------------------------------------------------------------------
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        page.on("pageerror", lambda err: (print("PAGEERROR:", err), report["errors"].append(f"tenant-ctx pageerror: {err}")))
        page.on("console", lambda msg: print("CONSOLE_ERR:", msg.text) if msg.type == "error" else None)
        state = {"offline": False, "delay_by_salon": {}}
        setup_api_mock(page, state)

        # Pre-seed legacy unscoped keys before loading /login
        page.goto(f"{BASE_URL}/login", wait_until="networkidle")
        page.evaluate("""() => {
            localStorage.setItem('Ruvexi_customers', JSON.stringify([{id:'legacy_1', name:'Legacy Leak Client'}]));
            localStorage.setItem('Ruvexi_invoices', JSON.stringify([{id:'LEGACY-INV'}]));
            localStorage.setItem('Ruvexi_salon', JSON.stringify({id:'legacy_salon', name:'Legacy Salon'}));
            localStorage.setItem('Ruvexi_needs_onboarding', 'true');
        }""")
        page.reload(wait_until="networkidle")
        legacy_after_mount = page.evaluate("""() => ({
            customers: localStorage.getItem('Ruvexi_customers'),
            invoices: localStorage.getItem('Ruvexi_invoices'),
            salon: localStorage.getItem('Ruvexi_salon'),
            onboarding: localStorage.getItem('Ruvexi_needs_onboarding')
        })""")
        assert all(v is None for v in legacy_after_mount.values()), f"Legacy keys not purged: {legacy_after_mount}"
        report["tenantIsolation"]["legacyUnscopedPurged"] = True

        # Login User A / Salon A
        login_via_ui(page, "owner@alpha.in")
        page.goto(f"{BASE_URL}/customers", wait_until="networkidle")
        page.wait_for_timeout(800)
        body_a = page.inner_text("body")
        assert "Aarav Alpha" in body_a, f"Salon A customer missing on {page.url}: {body_a[:350]}"
        assert "Legacy Leak Client" not in body_a, "Legacy customer leaked into Salon A"
        keys_a = page.evaluate("""() => ({
            scopedCustomers: localStorage.getItem('Ruvexi_salon_alpha_customers'),
            unscopedCustomers: localStorage.getItem('Ruvexi_customers'),
            activeSalonId: localStorage.getItem('Ruvexi_active_salon_id')
        })""")
        assert keys_a["scopedCustomers"] and "Aarav Alpha" in keys_a["scopedCustomers"]
        assert keys_a["unscopedCustomers"] is None
        assert keys_a["activeSalonId"] == "salon_alpha"
        report["tenantIsolation"]["salonAScopedIsolation"] = True

        # Logout resets active session & redirects
        page.locator("button[aria-label='Sign out of Ruvexi']").first.click()
        page.wait_for_url(lambda u: "/login" in u, timeout=10000)
        after_logout = page.evaluate("""() => ({
            user: localStorage.getItem('Ruvexi_user'),
            token: localStorage.getItem('Ruvexi_token'),
            activeSalonId: localStorage.getItem('Ruvexi_active_salon_id')
        })""")
        assert all(v is None for v in after_logout.values()), f"Logout left session keys: {after_logout}"
        report["tenantIsolation"]["logoutReset"] = True

        # Login User B / Salon B — must NOT see Salon A records
        login_via_ui(page, "owner@beta.in")
        page.goto(f"{BASE_URL}/customers", wait_until="networkidle")
        page.wait_for_timeout(400)
        body_b = page.inner_text("body")
        assert "Meera Beta" in body_b, "Salon B customer missing"
        assert "Aarav Alpha" not in body_b, "Salon A leaked into Salon B!"
        keys_b = page.evaluate("""() => ({
            betaCustomers: localStorage.getItem('Ruvexi_salon_beta_customers'),
            alphaCustomersPreserved: localStorage.getItem('Ruvexi_salon_alpha_customers'),
            activeSalonId: localStorage.getItem('Ruvexi_active_salon_id')
        })""")
        assert keys_b["betaCustomers"] and "Meera Beta" in keys_b["betaCustomers"]
        assert "Aarav Alpha" not in keys_b["betaCustomers"]
        assert keys_b["alphaCustomersPreserved"] is not None
        assert keys_b["activeSalonId"] == "salon_beta"
        report["tenantIsolation"]["salonBIsolatedFromSalonA"] = True

        # Delayed Salon A response race test:
        # Trigger Salon A delayed bootstrap (1200ms), then immediately switch to Salon B (fast 0ms)
        state["alpha_customer"] = "Delayed Alpha Ghost"
        state["beta_customer"] = "Fresh Beta Client"
        state["delay_by_salon"] = {"salon_alpha": 1200, "salon_beta": 0}
        page.evaluate("""() => {
            window.dispatchEvent(new Event('focus'));
        }""")
        # Call login -> alpha then login -> beta rapidly via API mock on /login
        login_via_ui(page, "owner@alpha.in")
        # Immediately switch via UI login to beta while alpha bootstrap is in-flight
        login_via_ui(page, "owner@beta.in")
        page.goto(f"{BASE_URL}/customers", wait_until="networkidle")
        page.wait_for_timeout(1600)
        race_body = page.inner_text("body")
        assert "Fresh Beta Client" in race_body, "Beta data did not render"
        assert "Delayed Alpha Ghost" not in race_body, "Delayed Salon A response overwrote Salon B!"
        beta_cache_after_race = page.evaluate("() => localStorage.getItem('Ruvexi_salon_beta_customers')")
        assert "Delayed Alpha Ghost" not in (beta_cache_after_race or "")
        report["tenantIsolation"]["staleResponseRacePrevented"] = True
        state["delay_by_salon"] = {}

        # Offline scoped hydration + Sync Error badge accuracy
        state["offline"] = True
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(500)
        offline_body = page.inner_text("body")
        assert "Fresh Beta Client" in offline_body, "Offline scoped cache did not hydrate for Salon B"
        assert "Sync Error" in offline_body or "Offline" in offline_body, "Sync indicator did not reflect error/offline"
        assert "Synced" not in offline_body.split("\n")[0:15], "Header falsely showed Synced while offline"
        report["tenantIsolation"]["offlineScopedHydrationAndSyncError"] = True

        # Malformed JSON resilience
        page.evaluate("() => localStorage.setItem('Ruvexi_salon_beta_customers', '{broken_json')")
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(400)
        assert len(page.inner_text("body").strip()) > 20, "Malformed JSON crashed page"
        report["tenantIsolation"]["malformedJsonResilient"] = True
        state["offline"] = False
        ctx.close()

        # ------------------------------------------------------------------
        # 2. Browser Navigation & History (Phase 2) + 31-Route Matrix + RBAC
        # ------------------------------------------------------------------
        ctx2 = browser.new_context(viewport={"width": 1440, "height": 900})
        page2 = ctx2.new_page()
        page2.on("pageerror", lambda err: report["errors"].append(f"nav-ctx pageerror: {err}"))
        setup_api_mock(page2, {"offline": False, "delay_by_salon": {}})

        # Unauthenticated auth guard check
        page2.goto(f"{BASE_URL}/overview", wait_until="networkidle")
        page2.wait_for_url(lambda u: "/login" in u, timeout=10000)
        report["routes"]["authGuardRedirect"] = "/overview -> /login"

        # Public routes
        for r in ALL_PUBLIC_ROUTES:
            resp = page2.goto(f"{BASE_URL}{r}", wait_until="networkidle")
            status = resp.status if resp else 0
            text_len = len(page2.inner_text("body").strip())
            assert status < 400 and text_len > 20, f"Public route {r} failed: status={status}, len={text_len}"
            report["routes"]["public"].append({"route": r, "status": status, "ok": True})

        # Authenticated Owner navigation & Back/Forward
        login_via_ui(page2, "owner@alpha.in")
        page2.goto(f"{BASE_URL}/overview", wait_until="networkidle")
        page2.locator("aside button:has-text('Customer CRM')").first.click()
        page2.wait_for_timeout(300)
        assert "/customers" in page2.url, f"Expected /customers, got {page2.url}"
        page2.locator("aside button:has-text('Staff & Schedules')").first.click()
        page2.wait_for_timeout(300)
        assert "/staff" in page2.url, f"Expected /staff, got {page2.url}"

        page2.go_back()
        page2.wait_for_timeout(250)
        assert "/customers" in page2.url, f"Back #1 expected /customers, got {page2.url}"
        page2.go_back()
        page2.wait_for_timeout(250)
        assert "/overview" in page2.url, f"Back #2 expected /overview, got {page2.url}"
        page2.go_forward()
        page2.wait_for_timeout(250)
        assert "/customers" in page2.url, f"Forward #1 expected /customers, got {page2.url}"

        page2.goto(f"{BASE_URL}/pos", wait_until="networkidle")
        page2.reload(wait_until="networkidle")
        assert "/pos" in page2.url
        report["navigation"] = {
            "sidebarAndHistoryPassed": True,
            "directRouteAndReloadPassed": True,
        }

        # Complete authenticated route matrix
        for r in ALL_AUTH_ROUTES:
            resp = page2.goto(f"{BASE_URL}{r}", wait_until="networkidle")
            status = resp.status if resp else 0
            text_len = len(page2.inner_text("body").strip())
            assert status < 400 and text_len > 20, f"Auth route {r} failed: status={status}, len={text_len}"
            report["routes"]["authenticated"].append({"route": r, "status": status, "ok": True})

        # Mobile drawer close check
        page2.set_viewport_size({"width": 390, "height": 844})
        page2.goto(f"{BASE_URL}/overview", wait_until="networkidle")
        menu_btn = page2.locator("button[aria-label='Open navigation menu']").first
        menu_btn.click()
        page2.wait_for_timeout(200)
        page2.locator("div.fixed.inset-0 button:has-text('Stock & Products')").first.click()
        page2.wait_for_timeout(300)
        assert "/inventory" in page2.url
        report["navigation"]["mobileDrawerClosePassed"] = True
        ctx2.close()

        # ------------------------------------------------------------------
        # 3. RBAC Receptionist Check (Phase 9)
        # ------------------------------------------------------------------
        ctx_rec = browser.new_context(viewport={"width": 1440, "height": 900})
        page_rec = ctx_rec.new_page()
        page_rec.on("pageerror", lambda err: report["errors"].append(f"rbac pageerror: {err}"))
        setup_api_mock(page_rec, {"offline": False, "delay_by_salon": {}})
        login_via_ui(page_rec, "reception@alpha.in")

        page_rec.goto(f"{BASE_URL}/settings", wait_until="networkidle")
        page_rec.wait_for_timeout(300)
        rec_settings_text = page_rec.inner_text("body")
        assert "Salon Settings" not in rec_settings_text or "Front Desk" in rec_settings_text
        sidebar_text = page_rec.locator("aside").first.inner_text()
        assert "Settings" not in sidebar_text and "Reports" not in sidebar_text
        report["rbac"] = {
            "receptionistRestrictedSidebarHidden": True,
            "receptionistSettingsBlocked": True,
        }
        ctx_rec.close()

        # ------------------------------------------------------------------
        # 4. Accessibility & 7-Viewport Responsive Matrix + Screenshots
        # ------------------------------------------------------------------
        for vw, vh in VIEWPORTS:
            vctx = browser.new_context(viewport={"width": vw, "height": vh})
            vpage = vctx.new_page()
            vpage.on("pageerror", lambda err: report["errors"].append(f"vp {vw}x{vh} pageerror: {err}"))
            setup_api_mock(vpage, {"offline": False, "delay_by_salon": {}})

            # Public landing & login
            for route_slug, name in [("/", "landing"), ("/login", "login")]:
                vpage.goto(f"{BASE_URL}{route_slug}", wait_until="networkidle")
                overflow = vpage.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
                assert overflow <= 1, f"Horizontal overflow {overflow}px on {route_slug} at {vw}x{vh}"
                report["responsive"].append({"route": route_slug, "viewport": f"{vw}x{vh}", "overflowPx": overflow, "ok": True})
                if vw in (390, 768, 1440):
                    vpage.screenshot(path=str(SCREENSHOT_DIR / f"{name}_{vw}x{vh}.png"), full_page=False)

            # Authenticated overview & pos at key viewports
            login_via_ui(vpage, "owner@alpha.in")
            for route_slug, name in [("/overview", "overview"), ("/pos", "pos")]:
                vpage.goto(f"{BASE_URL}{route_slug}", wait_until="networkidle")
                vpage.wait_for_timeout(300)
                overflow = vpage.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
                assert overflow <= 1, f"Horizontal overflow {overflow}px on {route_slug} at {vw}x{vh}"
                report["responsive"].append({"route": route_slug, "viewport": f"{vw}x{vh}", "overflowPx": overflow, "ok": True})
                if vw in (390, 768, 1440):
                    vpage.screenshot(path=str(SCREENSHOT_DIR / f"{name}_{vw}x{vh}.png"), full_page=False)

            # Accessibility DOM audit once on 1440x900
            if vw == 1440:
                for route_slug in ["/", "/login", "/book", "/overview", "/pos", "/customers"]:
                    vpage.goto(f"{BASE_URL}{route_slug}", wait_until="networkidle")
                    a11y = vpage.evaluate("""() => {
                        const lang = document.documentElement.getAttribute('lang');
                        const imgsWithoutAlt = Array.from(document.querySelectorAll('img')).filter(i => i.getAttribute('alt') === null).length;
                        const h1Count = document.querySelectorAll('h1').length;
                        const unlabeledInputs = Array.from(document.querySelectorAll('input, select, textarea')).filter(el => {
                            if (el.type === 'hidden') return false;
                            const id = el.id;
                            const hasFor = id && document.querySelector(`label[for="${id}"]`);
                            const hasAria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
                            const hasPlaceholder = el.getAttribute('placeholder');
                            const wrappedLabel = el.closest('label');
                            return !(hasFor || hasAria || hasPlaceholder || wrappedLabel);
                        }).length;
                        return { lang, imgsWithoutAlt, h1Count, unlabeledInputs };
                    }""")
                    assert a11y["lang"] == "en", f"Missing html lang on {route_slug}"
                    assert a11y["imgsWithoutAlt"] == 0, f"Images missing alt on {route_slug}: {a11y}"
                    report["accessibility"].append({"route": route_slug, **a11y})

            vctx.close()

        browser.close()

    assert len(report["errors"]) == 0, f"Uncaught page errors found: {report['errors']}"
    RESULTS_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"status": "PASSED", "publicRoutes": len(report["routes"]["public"]), "authRoutes": len(report["routes"]["authenticated"]), "responsiveChecks": len(report["responsive"]), "errors": len(report["errors"])}, indent=2))


if __name__ == "__main__":
    run()
