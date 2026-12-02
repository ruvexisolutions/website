"""RUVEXI Live UAT Playwright Browser Verification Suite.

Separated strictly from P2 mocked/offline smoke tests (`tests/e2e/p2_verify.py`).
Requires an explicit, isolated UAT environment (`RUVEXI_ENV=uat`, `NEXT_PUBLIC_APP_ENV=uat`,
`UAT_WEBSITE_URL`, `NEXT_PUBLIC_API_URL`, and dedicated UAT credentials).
Fails closed when UAT is not configured.
"""

import json
import os
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parents[2]
RESULTS_PATH = ROOT_DIR / "tests" / "uat" / "uat-browser-results.json"
ARTIFACTS_DIR = ROOT_DIR / "tests" / "uat" / "artifacts"
PROD_MARKERS = ("ruvexisolutions.com", "jpkxwdwjrgerdqxjxesw.supabase.co")


def fail_blocked(reason: str):
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    RESULTS_PATH.write_text(
        json.dumps({"status": "BLOCKED — UAT ENVIRONMENT NOT CONFIGURED", "reason": reason}, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"[UAT BROWSER BLOCKED] {reason}", file=sys.stderr)
    sys.exit(1)


def main():
    if os.environ.get("RUVEXI_ENV", "").lower() != "uat" or os.environ.get("NEXT_PUBLIC_APP_ENV", "").lower() != "uat":
        fail_blocked("RUVEXI_ENV=uat and NEXT_PUBLIC_APP_ENV=uat must both be set.")

    base_url = os.environ.get("UAT_WEBSITE_URL", "").strip().rstrip("/")
    api_url = os.environ.get("NEXT_PUBLIC_API_URL", "").strip().rstrip("/")
    owner_email = os.environ.get("UAT_OWNER_EMAIL", "").strip()
    owner_password = os.environ.get("UAT_OWNER_PASSWORD", "").strip()

    if not all([base_url, api_url, owner_email, owner_password]):
        fail_blocked("Missing UAT_WEBSITE_URL, NEXT_PUBLIC_API_URL, UAT_OWNER_EMAIL, or UAT_OWNER_PASSWORD.")

    for marker in PROD_MARKERS:
        if marker in base_url.lower() or marker in api_url.lower():
            fail_blocked(f"Refusing production marker '{marker}' in UAT browser test.")

    run_tag = f"UAT_P3_{int(time.time())}"
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    results = {"status": "PASSED", "runTag": run_tag, "checks": []}

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        context.tracing.start(screenshots=True, snapshots=True)
        page = context.new_page()
        try:
            page.goto(f"{base_url}/login", wait_until="networkidle")
            page.locator('input[type="text"], input[type="email"]').first.fill(owner_email)
            page.locator('input[type="password"]').first.fill(owner_password)
            page.locator('button[type="submit"]').first.click()
            page.wait_for_url(lambda u: "/login" not in u, timeout=20000)
            results["checks"].append({"name": "owner_live_login", "ok": True})

            for route in ["/overview", "/customers", "/appointments", "/pos"]:
                page.goto(f"{base_url}{route}", wait_until="networkidle")
                results["checks"].append({"name": f"route_{route}", "ok": True})

            page.locator("button[aria-label='Sign out of Ruvexi']").first.click()
            page.wait_for_url(lambda u: "/login" in u, timeout=15000)
            results["checks"].append({"name": "logout_redirect", "ok": True})
        except Exception as exc:
            page.screenshot(path=str(ARTIFACTS_DIR / f"failure_{run_tag}.png"))
            context.tracing.stop(path=str(ARTIFACTS_DIR / f"trace_{run_tag}.zip"))
            RESULTS_PATH.write_text(
                json.dumps({"status": "FAILED", "error": str(exc), "checks": results["checks"]}, indent=2) + "\n",
                encoding="utf-8",
            )
            raise
        else:
            context.tracing.stop()
        finally:
            browser.close()

    RESULTS_PATH.write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
