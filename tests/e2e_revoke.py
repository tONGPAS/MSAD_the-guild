#Dec 4: the Guild Master can revoke a boss hit with a weak explanation. Run right after e2e_cr03.py.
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
ogre = sql("select id from challenges where title like '%Ogre%' limit 1")
#A fresh junk hit on the Ogre: line 7 is one of its bugs
cara_id = sql("select id from users where email='cara@cit.edu'")
bug = sql(f"select (ord - 1) from challenges c, jsonb_array_elements(c.bugs) with ordinality as b(v, ord) where c.id='{ogre}' and b.v->'lines' @> '[7]' limit 1")
sql(f"delete from boss_hits where challenge_id='{ogre}' and bug={bug}")
sql(f"insert into boss_hits (challenge_id, user_id, line, body, bug) values ('{ogre}', '{cara_id}', 7, 'asdf qwer zxcv asdf qwer zxcv', {bug})")
found_before = int(sql(f"select count(*) from boss_hits where challenge_id='{ogre}' and bug is not null"))

with sync_playwright() as p:
    br = p.chromium.launch()
    def login(email, pw):
        pg = br.new_context(viewport={"width": 1280, "height": 900}).new_page()
        pg.goto(BASE + "/signin"); pg.fill("#email", email); pg.fill("#password", pw)
        pg.click("button[type=submit]"); pg.wait_for_url(lambda u: "/signin" not in u)
        return pg
    fac = login("faculty@cit.edu", "ChangeMe-12345")
    fac.goto(f"{BASE}/faculty/challenges/{ogre}"); fac.wait_for_load_state("networkidle")
    item = fac.locator("#bugs-h + ul > li").nth(int(bug))
    check("a found bug shows a Revoke hit button", item.locator("button:has-text('Revoke hit')").count() == 1)
    item.locator("button:has-text('Revoke hit')").click()
    item.locator("textarea").fill("too short")
    item.locator("button[type=submit]").click()
    fac.wait_for_timeout(1200)
    check("a reason under 10 characters is refused", sql(f"select count(*) from boss_hits where challenge_id='{ogre}' and bug={bug}") == "1")
    item.locator("textarea").fill("The explanation is gibberish; say what is wrong on the line.")
    item.locator("button[type=submit]").click()
    #The page re-renders at once: the bug goes back to "Not found yet" and the button disappears
    fac.locator("#bugs-h + ul > li").nth(int(bug)).get_by_text("Not found yet").wait_for(timeout=10_000)
    check("the hit is revoked and the bug is back in play", sql(f"select count(*) from boss_hits where challenge_id='{ogre}' and bug={bug}") == "0")
    check("the strike stays on record as a miss", sql(f"select count(*) from boss_hits where challenge_id='{ogre}' and user_id='{cara_id}' and line=7 and bug is null") == "1")
    check("the boss heals 1 HP", int(sql(f"select count(*) from boss_hits where challenge_id='{ogre}' and bug is not null")) == found_before - 1)
    check("the student is told why", "gibberish" in sql(f"select message from notifications where user_id='{cara_id}' order by created_at desc limit 1"))
    check("the revoke is audit-logged", sql("select count(*) from audit_logs where action='BOSS_HIT_REVOKED'") == "1")
    fac.reload(); fac.wait_for_load_state("networkidle")
    check("the bug reads Not found yet again", fac.locator("#bugs-h + ul > li").nth(int(bug)).get_by_text("Not found yet").count() == 1)
    #A defeated boss's hits are final
    dragon = sql("select id from challenges where title like '%Dragon%' limit 1")
    fac.goto(f"{BASE}/faculty/challenges/{dragon}"); fac.wait_for_load_state("networkidle")
    defeated = sql(f"select count(*) = jsonb_array_length((select bugs from challenges where id='{dragon}')) from boss_hits where challenge_id='{dragon}' and bug is not null") == "t"
    check("a defeated boss offers no Revoke button", (not defeated) or fac.locator("button:has-text('Revoke hit')").count() == 0)
    #Students never see the button
    cara = login("cara@cit.edu", "Password-123")
    cara.goto(f"{BASE}/challenges/{ogre}"); cara.wait_for_load_state("networkidle")
    check("students get no Revoke button", cara.locator("button:has-text('Revoke hit')").count() == 0)
    br.close()

failed = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
sys.exit(1 if failed else 0)
