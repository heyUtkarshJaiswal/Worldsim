"""Optional Playwright checks. Run npm start first."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    engine = os.getenv("ENGINE", "chromium")
    browser = getattr(pw, engine).launch(**({"executable_path": "/usr/bin/chromium"} if engine == "chromium" and os.path.isfile("/usr/bin/chromium") else {}))
    for width in [1440, 768, 390, 320]:
        page = browser.new_page(viewport={"width": width, "height": 900}, has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto("http://127.0.0.1:8000")
        page.set_default_timeout(4000)
        page.select_option("#level", "5")
        assert "-14 percentage points" in page.inner_text("#paired")
        page.select_option("#scenario","0")
        page.select_option("#agent","0")
        page.check("#safe")
        page.select_option("#edit",label="Restricted")
        canvas=page.locator("canvas")
        canvas.scroll_into_view_if_needed()
        rect=canvas.bounding_box()
        def point(i):
            return rect['x']+(i+.5)*rect['width']/17, rect['y']+.5*rect['height']/11
        page.touchscreen.tap(*point(2))
        page.mouse.move(*point(2))
        page.mouse.down()
        page.mouse.move(*point(1), steps=5)
        page.mouse.up()
        page.click("#next")
        assert page.inner_text("#tick")=="T + 0"
        page.click("#reject")
        assert '"decision":"Reject"' in page.text_content("#log")
        page.click("#next")
        assert '"actual":17' in page.text_content("#log")
        page.click("#reset")
        page.click("#compare")
        page.click("#next")
        assert page.locator("figcaption").count()==3
        assert page.evaluate("document.body.scrollWidth")<=width
        assert not errors, errors
        print(engine,width,"passed")
        page.close()
    browser.close()
