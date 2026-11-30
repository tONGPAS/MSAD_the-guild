#Guild Master's Seal, Boss Battles and Commendations (CR-03). Needs a fresh database with the
#seeded faculty@cit.edu / ChangeMe-12345, the app on localhost:3000, local psql access, and Playwright.
#Run: python tests/e2e_cr03.py
import re, subprocess
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3000"
SHOTS = "tests/screenshots"
subprocess.run(["mkdir", "-p", SHOTS])
results = []

def check(name, cond):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name, flush=True)

def sql(q):
    return subprocess.run(["psql", "-h", "localhost", "-U", "postgres", "guild", "-tAc", q], capture_output=True, text=True).stdout.strip()

def no_tour():
    sql("update users set tour_done_at = now() where tour_done_at is null")

with sync_playwright() as p:
    br = p.chromium.launch()
    def ctx(w=1280, h=900):
        return br.new_context(viewport={"width": w, "height": h}).new_page()

    fac = ctx()
    fac.goto(BASE + "/signin")
    fac.fill("#email", "faculty@cit.edu"); fac.fill("#password", "ChangeMe-12345")
    fac.click("button[type=submit]"); fac.wait_for_url("**/consent")
    fac.click("text=I agree, continue"); fac.wait_for_url("**/faculty/quests")
    no_tour()

    codes = {}
    for email in ("amy@cit.edu", "ben@cit.edu", "cara@cit.edu"):
        fac.goto(BASE + "/faculty/users")
        fac.fill("#inv-email", email); fac.click("text=Create invitation"); fac.wait_for_selector("text=Invitation created")
        codes[email] = re.search(r"GUILD-\w{5}-\w{5}", fac.inner_text("[role=status]")).group(0)

    def register(email, name):
        pg = ctx()
        pg.goto(f"{BASE}/register?code={codes[email]}")
        pg.fill("#name", name); pg.fill("#email", email); pg.fill("#password", "Password-123")
        pg.click("button[type=submit]"); pg.wait_for_url("**/consent")
        pg.click("text=I agree, continue"); pg.wait_for_url("**/quests")
        no_tour()
        return pg
    pages = {}
    for e, n in (("amy@cit.edu", "Amy Reyes"), ("ben@cit.edu", "Ben Cruz"), ("cara@cit.edu", "Cara Lim")):
        pages[e] = register(e, n)
    amy, ben, cara = pages["amy@cit.edu"], pages["ben@cit.edu"], pages["cara@cit.edu"]
    def uid(email): return sql(f"select id from users where email='{email}'")
    def xp(email, action): return int(sql(f"select coalesce(sum(points),0) from xp_events where user_id='{uid(email)}' and action='{action}'") or 0)

    # ---------------- Guild Master's Seal ----------------
    amy.goto(BASE + "/quests/new"); amy.wait_for_load_state("networkidle")
    amy.fill("#title", "Sum of an array"); amy.fill("#snippet", "int sum(int *a, int n) {\n    int s = 0;\n    for (int i = 0; i <= n; i++) s += a[i];\n    return s;\n}")
    amy.fill("#context", "Adds up every number in the array and returns the total.")
    amy.check("input[name=confirm]"); amy.click("text=Submit quest"); amy.wait_for_url("**/quests/*?submitted=*")
    ref = int(re.search(r"/quests/(\d+)", amy.url).group(1))
    reviewer = sql(f"select u.email from quests q join users u on u.id=q.reviewer_id where q.ref_no={ref}")
    rv = pages[reviewer]
    rv.goto(f"{BASE}/quests/{ref}/review"); rv.wait_for_load_state("networkidle")
    for crit, sc in (("Readability", 4), ("Correctness", 2), ("Structure", 4)):
        rv.locator("fieldset").filter(has_text=crit).locator(f"text={sc}").first.click()
    rv.click("[role=radio]:has-text('Issue')"); rv.fill("#comment", "The loop should start at 1 because arrays in C start at 1.")
    rv.click("text=Add issue")
    rv.click("[role=radio]:has-text('Praise')"); rv.fill("#comment", "Clear names, and returning the total keeps the function easy to reuse.")
    rv.click("text=Submit review"); rv.wait_for_url(f"**/quests/{ref}?reviewed=*")

    fac.goto(BASE + "/faculty/quests"); fac.wait_for_load_state("networkidle")
    tab = fac.get_by_role("link", name=re.compile("Review checks"))
    check("Guild Master has a Review checks tab with a count", tab.count() == 1 and "1" in tab.inner_text())
    fac.goto(BASE + "/faculty/reviews"); fac.wait_for_load_state("networkidle")
    check("review checks lists the new peer review", fac.get_by_text("Sum of an array").count() == 1 and fac.get_by_text("2 of 2 to check").count() == 1)
    fac.screenshot(path=f"{SHOTS}/s01-review-checks.png", full_page=True)
    fac.click("text=Sum of an array"); fac.wait_for_url(f"**/quests/{ref}")
    check("each peer comment has seal controls", fac.get_by_text("Guild Master's Seal").count() == 2)

    praise = fac.locator("li").filter(has_text="Clear names")
    praise.get_by_role("button", name="Endorse, it's right").click()
    fac.wait_for_selector("text=Endorsed by the Guild Master")
    check("endorse pays the reviewer 10 XP", xp(reviewer, "SEAL_ENDORSED") == 10)
    issue = fac.locator("li").filter(has_text="arrays in C start at 1")
    issue.get_by_role("button", name="Correct it").click()
    issue.locator("textarea").fill("short")
    fac.evaluate("document.querySelectorAll('textarea[name=note]').forEach(t => t.removeAttribute('minlength'))")
    issue.get_by_role("button", name="Add correction").click()
    fac.wait_for_selector("text=Write the correction")
    check("a correction needs a real explanation (server check)", True)
    issue.locator("textarea").fill("C arrays start at 0, so starting at 0 is right. The real bug is i <= n, which reads one past the end; use i < n.")
    issue.get_by_role("button", name="Add correction").click()
    fac.wait_for_selector("text=Guild Master's correction")
    check("correction saved and shown", fac.get_by_text("The real bug is i <= n").count() == 1)
    check("sealed comments lose their controls", fac.get_by_text("Guild Master's Seal").count() == 0)
    check("correction cost nobody XP", xp(reviewer, "SEAL_ENDORSED") == 10 and sql(f"select count(*) from xp_events where action like 'SEAL%'") == "1")
    check("seals are audit-logged", sql("select count(*) from audit_logs where action='SEAL'") == "2")
    fac.screenshot(path=f"{SHOTS}/s02-sealed-faculty.png", full_page=True)

    amy.goto(f"{BASE}/quests/{ref}"); amy.wait_for_load_state("networkidle")
    check("submitter sees the correction under the wrong comment", amy.get_by_text("The real bug is i <= n").count() == 1)
    check("submitter sees the endorsement", amy.get_by_text("Endorsed by the Guild Master").count() == 1)
    check("students get no seal controls", amy.get_by_text("Guild Master's Seal").count() == 0)
    check("submitter was told about the correction", sql(f"select count(*) from notifications where user_id='{uid('amy@cit.edu')}' and message like '%corrected a comment%'") == "1")
    amy.screenshot(path=f"{SHOTS}/s03-sealed-student.png", full_page=True)
    rv.goto(f"{BASE}/quests/{ref}"); rv.wait_for_load_state("networkidle")
    check("reviewer sees the +10 XP on the endorsement", rv.get_by_text("Endorsed by the Guild Master · +10 XP").count() == 1)
    check("reviewer was notified of both seals", sql(f"select count(*) from notifications where user_id='{uid(reviewer)}' and message like 'The Guild Master%'") == "2")
    fac.goto(BASE + "/faculty/reviews"); fac.wait_for_load_state("networkidle")
    check("fully sealed reviews leave the to-check list", fac.get_by_text("Every review has your seal").count() >= 1)
    fac.goto(BASE + "/faculty/reviews?show=all"); fac.wait_for_load_state("networkidle")
    check("'All reviews' still shows it as sealed", fac.get_by_text("All sealed").count() == 1)

    # ---------------- Boss battle ----------------
    fac.goto(BASE + "/faculty/challenges/new"); fac.wait_for_load_state("networkidle")
    check("template gallery has a Boss battles group", fac.get_by_role("heading", name="Boss battles", exact=True).count() == 1)
    fac.goto(f"{BASE}/faculty/challenges/new?template=segfault-dragon"); fac.wait_for_load_state("networkidle")
    check("boss template prefills its planted bugs", fac.input_value("#bugs").startswith("7, 8: The loop runs"))
    good_bugs = fac.input_value("#bugs")
    fac.fill("#bugs", "99: there is no line 99")
    fac.click("text=Publish challenge"); fac.wait_for_selector("text=Line numbers must be between 1 and 27")
    check("bug lines outside the code are refused", True)
    fac.fill("#bugs", "the loop is wrong")
    fac.click("text=Publish challenge"); fac.wait_for_selector("text=line numbers: what is wrong")
    check("bugs without line numbers are refused", True)
    fac.fill("#bugs", good_bugs)
    fac.click("text=Publish challenge"); fac.wait_for_url("**/faculty/challenges/*?created=1")
    boss = fac.url.split("/")[-1].split("?")[0]
    check("boss saved with 5 bugs as a Guild challenge", sql(f"select kind::text || scope::text || jsonb_array_length(bugs) from challenges where id='{boss}'") == "BOSSGUILD5")

    amy.goto(BASE + "/challenges"); amy.wait_for_load_state("networkidle")
    check("student sees the boss card with full HP", amy.get_by_text("The Segfault Dragon").count() >= 1 and amy.get_by_text("5/5").count() >= 1)
    amy.goto(f"{BASE}/challenges/{boss}"); amy.wait_for_load_state("networkidle")
    check("boss page shows HP and the strike form", amy.get_by_role("meter").count() == 1 and amy.get_by_role("button", name="Strike!").count() == 1)
    check("bug labels stay hidden until found", amy.get_by_text("A hidden bug, still out there").count() == 5 and amy.get_by_text("leaves no room").count() == 0)
    amy.screenshot(path=f"{SHOTS}/b01-boss-full.png", full_page=True)

    def strike(pg, line, text, cid=None, lands=True):
        pg.goto(f"{BASE}/challenges/{cid or boss}"); pg.wait_for_load_state("networkidle")
        pg.fill("#line", str(line)); pg.fill("#body", text); pg.click("text=Strike!")
        if lands: pg.wait_for_url("**strike=*")
        else: pg.wait_for_selector("form [role=alert]")
        pg.wait_for_load_state("networkidle")

    strike(amy, 14, "too short", lands=False)
    check("a strike must explain the bug", amy.get_by_text("Explain the bug in at least 6 words").count() == 1)
    strike(amy, 3, "This include looks wrong to me honestly")
    check("a wrong line is a miss", "strike=miss" in amy.url and amy.get_by_text("Misses left: 2").count() == 1)
    strike(amy, 14, "malloc of strlen has no room for the terminating null byte")
    check("the first to find a bug lands a hit", "strike=hit" in amy.url and amy.get_by_text("4/5").count() >= 1)
    check("the found bug is revealed with its finder", amy.get_by_text("leaves no room").count() == 1 and amy.get_by_text("found by you").count() == 1)
    amy.screenshot(path=f"{SHOTS}/b02-boss-hit.png", full_page=True)
    strike(ben, 14, "malloc does not leave room for the null terminator")
    check("a bug already found is 'too late', not a hit", "strike=dup" in ben.url and ben.get_by_text("Amy Reyes already found").count() == 1)
    check("'too late' does not use up a miss", sql(f"select count(*) from boss_hits where user_id='{uid('ben@cit.edu')}'") == "0")
    strike(ben, 8, "Loop condition uses <= so it writes past the end")
    strike(ben, 23, "Single equals assigns zero instead of comparing it")
    strike(cara, 26, "The copied name is never freed before returning")
    check("hits from three students", sql(f"select count(distinct user_id) from boss_hits where challenge_id='{boss}' and bug is not null") == "3")
    check("no loot before the boss falls", xp("amy@cit.edu", "CHALLENGE") == 0)
    strike(cara, 10, "Returning a local array that dies when the function ends")
    check("the last bug defeats the boss", "strike=win" in cara.url and cara.get_by_text("Victory!").count() == 1)
    check("everyone who landed a hit gets the loot", all(xp(e, "CHALLENGE") == 40 for e in ("amy@cit.edu", "ben@cit.edu", "cara@cit.edu")))
    check("loot is paid once", sql(f"select count(*) from xp_events where ref_id='{boss}'") == "3" and sql(f"select rewarded_at is not null from challenges where id='{boss}'") == "t")
    check("the defeat is audit-logged", sql(f"select count(*) from audit_logs where action='BOSS_DEFEATED' and target='{boss}'") == "1")
    cara.screenshot(path=f"{SHOTS}/b03-boss-defeated.png", full_page=True)
    amy.goto(f"{BASE}/challenges/{boss}"); amy.wait_for_load_state("networkidle")
    check("no strike form once the boss is defeated", amy.get_by_role("button", name="Strike!").count() == 0)
    amy.goto(BASE + "/challenges"); amy.wait_for_load_state("networkidle")
    check("the card shows the boss defeated", amy.get_by_text("Defeated").count() >= 1)

    fac.goto(f"{BASE}/faculty/challenges/{boss}"); fac.wait_for_load_state("networkidle")
    check("Guild Master sees every strike, hit or miss", fac.get_by_text("Strikes (6)").count() == 1 and fac.get_by_text("Miss", exact=True).count() == 1)
    fac.screenshot(path=f"{SHOTS}/b04-boss-faculty.png", full_page=True)

    fac.goto(f"{BASE}/faculty/challenges/new?template=average-ogre"); fac.wait_for_load_state("networkidle")
    fac.click("text=Publish challenge"); fac.wait_for_url("**/faculty/challenges/*?created=1")
    ogre = fac.url.split("/")[-1].split("?")[0]
    for line in (1, 2, 3):
        strike(cara, line, "I think this include line is the problem here", cid=ogre)
    check("after 3 misses a student can't strike that boss", cara.get_by_role("button", name="Strike!").count() == 0 and cara.get_by_text("used all your misses").count() == 1)
    phone = br.new_context(viewport={"width": 390, "height": 844}, storage_state=amy.context.storage_state()).new_page()
    phone.goto(f"{BASE}/challenges/{ogre}"); phone.wait_for_load_state("networkidle")
    check("boss page fits a phone screen", phone.evaluate("document.documentElement.scrollWidth") <= 392)
    phone.screenshot(path=f"{SHOTS}/b05-boss-phone.png", full_page=True)

    # ---------------- Commendation ----------------
    fac.goto(f"{BASE}/guild/{uid('amy@cit.edu')}"); fac.wait_for_load_state("networkidle")
    fac.click("text=Commend Amy")
    fac.fill("#reason", "short")
    fac.evaluate("document.querySelector('#reason').removeAttribute('minlength')")
    fac.click("text=Send commendation"); fac.wait_for_selector("text=at least 10 characters")
    check("a commendation needs a reason (server check)", True)
    fac.fill("#reason", "Found the malloc bug that slew the dragon")
    fac.locator("label").filter(has_text="+25").click()
    fac.click("text=Send commendation"); fac.wait_for_selector("text=Commendation sent")
    check("commendation pays the chosen XP", xp("amy@cit.edu", "COMMENDATION") == 25)
    check("commendation is audit-logged", sql("select count(*) from audit_logs where action='COMMENDATION'") == "1")
    fac.reload(); fac.wait_for_load_state("networkidle")
    check("commendation shows on the profile", fac.get_by_text("“Found the malloc bug that slew the dragon”").count() == 1)
    fac.click("text=Commend Amy"); fac.fill("#reason", "Another great thing she did today")
    fac.click("text=Send commendation"); fac.wait_for_selector("text=already commended today")
    check("one commendation per student per day", xp("amy@cit.edu", "COMMENDATION") == 25)
    fac.goto(f"{BASE}/guild/{uid('ben@cit.edu')}"); fac.wait_for_load_state("networkidle")
    fac.click("text=Commend Ben"); fac.fill("#reason", "Steady reviewer all week long")
    fac.evaluate("document.querySelector('input[name=xp]').value = '999'")
    fac.click("text=Send commendation"); fac.wait_for_selector("text=Pick one of the XP amounts")
    check("XP outside the fixed amounts is refused (server check)", xp("ben@cit.edu", "COMMENDATION") == 0)
    amy.goto(BASE + "/quests"); amy.wait_for_load_state("networkidle")
    check("student home shows the fresh commendation", amy.get_by_text("The Guild Master commended you").count() == 1)
    amy.screenshot(path=f"{SHOTS}/m01-commend-home.png", full_page=True)
    ben.goto(f"{BASE}/guild/{uid('amy@cit.edu')}"); ben.wait_for_load_state("networkidle")
    check("students see commendations but can't give them", ben.get_by_text("Found the malloc bug").count() == 1 and ben.get_by_text("Commend Amy").count() == 0)
    check("commendation XP does not count toward challenges", sql(f"select count(*) from challenge_entries where user_id='{uid('amy@cit.edu')}'") == "1")

    br.close()

passed = sum(1 for _, ok in results if ok)
print(f"\n{passed}/{len(results)} checks passed")
raise SystemExit(0 if passed == len(results) else 1)
