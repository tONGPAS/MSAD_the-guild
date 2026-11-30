#Nov 30 QoL pass: theme toggle, copy code, word counters, review drafts, click-to-pick lines,
#live boss HP, profile counts, next-quest link. Run right after e2e_cr03.py (uses its people and bosses).
import subprocess, sys
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3000"
results = []
def check(name, cond):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name, flush=True)
def sql(q):
    return subprocess.run(["psql", "-h", "localhost", "-U", "postgres", "guild", "-tAc", q], capture_output=True, text=True).stdout.strip()

sql("update users set tour_done_at = now() where tour_done_at is null")
with sync_playwright() as p:
    br = p.chromium.launch()
    def login(email):
        ctx = br.new_context(viewport={"width": 1280, "height": 900}, permissions=["clipboard-read", "clipboard-write"])
        pg = ctx.new_page()
        pg.goto(BASE + "/signin"); pg.fill("#email", email); pg.fill("#password", "Password-123")
        pg.click("button[type=submit]"); pg.wait_for_url(lambda u: "/signin" not in u)
        return pg
    amy, cara = login("amy@cit.edu"), login("cara@cit.edu")

    #Theme toggle: flips, and the choice survives a reload
    before = amy.evaluate("document.documentElement.dataset.theme || ''")
    amy.click("button[aria-label^='Switch to']")
    after = amy.evaluate("document.documentElement.dataset.theme")
    amy.reload(); amy.wait_for_load_state("networkidle")
    check("theme toggle switches light/dark", after in ("light", "dark") and after != before)
    check("theme choice survives a reload", amy.evaluate("document.documentElement.dataset.theme") == after)

    #Copy code
    amy.goto(BASE + "/quests/1"); amy.wait_for_load_state("networkidle")
    amy.click("button:has-text('Copy code')")
    check("copy button copies the code", "int sum" in amy.evaluate("navigator.clipboard.readText()") and amy.get_by_text("Copied!").count() == 1)

    #Boss: click a line to pick it, word counter, live HP for a classmate
    ogre = sql("select id from challenges where title like '%Ogre%' limit 1")
    for pg in (amy, cara):
        pg.goto(f"{BASE}/challenges/{ogre}"); pg.wait_for_load_state("networkidle")
    amy.locator("[data-pick-lines] .code-editor .line").nth(6).click()
    check("clicking line 7 fills the strike line", amy.input_value("#line") == "7")
    amy.fill("#body", "the loop starts")
    check("strike word counter shows 3/6", amy.get_by_text("3/6 words").count() == 1)
    hp_before = cara.locator("[role=meter]").get_attribute("aria-valuenow")
    amy.fill("#body", "The loop starts at index one so it skips the first score entirely.")
    amy.click("text=Strike!"); amy.wait_for_url("**strike=*")
    cara.wait_for_timeout(12_000)
    hp_after = cara.locator("[role=meter]").get_attribute("aria-valuenow")
    check(f"classmate's boss HP drops live without reloading ({hp_before} -> {hp_after})", hp_before and hp_after and int(hp_after) == int(hp_before) - 1)

    #Profile counts
    amy.goto(BASE + "/profile"); amy.wait_for_load_state("networkidle")
    main = amy.inner_text("main")
    check("profile shows endorsed comments and commendations", "Endorsed comments" in main and "Commendations" in main)

    #Two quests waiting on Cara so the next-quest link has somewhere to go
    for t in ("Reverse a string in place", "Count vowels in a word"):
        amy.goto(BASE + "/quests/new"); amy.wait_for_load_state("networkidle")
        amy.fill("#title", t); amy.fill("#snippet", "int main(void) {\n    return 0;\n}"); amy.fill("#context", "Does what the title says.")
        amy.check("input[name=confirm]"); amy.click("text=Submit quest"); amy.wait_for_url("**/quests/*?submitted=*")
    cara_id = sql("select id from users where email='cara@cit.edu'")
    sql(f"update quests set reviewer_id='{cara_id}', status='IN_REVIEW', assigned_at=now() where title in ('Reverse a string in place','Count vowels in a word')")
    first, second = sql("select ref_no from quests where title='Reverse a string in place'"), sql("select ref_no from quests where title='Count vowels in a word'")

    #Review draft survives a refresh, with a word counter on the comment box
    cara.goto(f"{BASE}/quests/{first}/review"); cara.wait_for_load_state("networkidle")
    cara.locator("fieldset").filter(has_text="Readability").locator("text=4").click()
    cara.fill("#comment", "Line 2 returns zero but never reverses anything")
    check("comment word counter counts words", cara.get_by_text("8 words", exact=True).count() == 1)
    cara.wait_for_timeout(300); cara.reload(); cara.wait_for_load_state("networkidle"); cara.wait_for_timeout(300)
    check("unsent review draft comes back after a refresh", cara.input_value("#comment").startswith("Line 2 returns zero") and cara.get_by_text("Picked up where you left off").count() == 1)
    cara.locator("fieldset").filter(has_text="Correctness").locator("text=3").click()
    cara.locator("fieldset").filter(has_text="Structure").locator("text=4").click()
    cara.fill("#comment", "Line 2 returns zero but the function never reverses anything, so every call leaves the string unchanged. Add a two-index swap loop that walks in from both ends.")
    cara.click("text=Submit review"); cara.wait_for_url("**reviewed=1")
    link = cara.locator("a:has-text('Review it now')")
    check("after a review, the next assigned quest is one click away", link.count() == 1 and link.get_attribute("href") == f"/quests/{second}/review")
    check("draft is cleared once the review is sent", cara.evaluate(f"Object.keys(localStorage).filter(k=>k.startsWith('guild-draft:')).length") == 0)
    br.close()

failed = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
sys.exit(1 if failed else 0)
