# Draft Day — QA Test Plan

**App:** Draft Day (salary-cap head-to-head fantasy cricket)  
**Version under test:** `v0.12.0-pool-stats` + admin league members + mobile UX  
**Production URL:** https://draft-day-umber.vercel.app  
**Last updated:** December 2026

**Testing as a friend?** Go straight to [Section 3](#3-friend-test-manager-only-no-scoring).

Use this document to QA everything shipped so far. **Live cricket data sync (Phase 9) is not included** — scores and lock times are entered manually by an admin for testing.

---

## 1. What you are testing

Draft Day is a private fantasy cricket league where each manager:

- Builds a **16-player squad** (12 playing + 4 bench) within a **120-credit salary cap**
- Sets **captain (2×)** and **vice-captain (1×)**
- Plays a **head-to-head round-robin** against other managers
- Makes **transfers** between lock windows (3 free trades per round by default)
- Competes for **standings points** (Win 2 · Draw 1 · Loss 0) and **IPL-style playoffs** (top 4)

---

## 2. Before you start

### 2.1 Recommended setup

| Role | Who | Notes |
|------|-----|-------|
| **League admin (1)** | QA lead | Uses **QA Admin** account below; can promote/demote other admins |
| **Managers (3+)** | Other testers | Use **Manager 1–3** accounts; must be **selected for H2H** in Admin before schedule |
| **Browsers** | Chrome / Safari / Firefox | Test at least one mobile-width viewport (~375px) |

**Tip:** Use real but disposable email addresses (or Gmail `+` aliases, e.g. `you+qa-admin@gmail.com`). Password must be **at least 8 characters**. Use a **shared QA password** only on the test site — never reuse production passwords.

**Database:** Admin → League members needs migration `npm run migrate-team-participation` on the environment you test.

### 2.2 Standard test accounts

Create these accounts on the test URL (or fill in your own emails and keep this table updated).

| Label | Email (example) | Password (never write it here) | Team name | Admin? | H2H season? |
|-------|-------------------|----------------------|-----------|--------|-------------|
| **QA Admin** | `qa.admin@example.com` | _choose your own_ | `QA League Admin` | **Yes** | In season |
| **Manager 1** | `qa.mgr1@example.com` | _choose your own_ | `QA Strikers` | No | In season |
| **Manager 2** | `qa.mgr2@example.com` | _choose your own_ | `QA Spinners` | No | In season |
| **Manager 3** | `qa.mgr3@example.com` | _choose your own_ | `QA Allrounders` | No | In season |
| **Manager 4** (optional) | `qa.mgr4@example.com` | _choose your own_ | `QA Bench XI` | No | **Excluded** (for participation tests) |

**Your session (fill in if different):**

| Label | Email | Team name | Admin? | H2H season? |
|-------|-------|-----------|--------|-------------|
| QA Admin | | | ☐ | ☐ |
| Manager 1 | | | ☐ | ☐ |
| Manager 2 | | | ☐ | ☐ |
| Manager 3 | | | ☐ | ☐ |

### 2.3 Bootstrap procedure (do once per test environment)

1. **Sign up QA Admin** first *or* sign up anyone first, then log in as admin and use **Admin → League members** to grant **Admin** to the QA Admin account.
2. Sign up **Manager 1–3** (and optional Manager 4).
3. Log in as **QA Admin** → **Admin → League members**:
   - Confirm **QA Admin** shows **Admin**.
   - Set **In season** for Managers 1–3 (and QA Admin’s team if listed).
   - Set **Excluded** for Manager 4 if you created them (optional).
4. Confirm standings banner shows enough **selected** teams (need **≥ 2** for schedule).
5. Each manager builds and **saves** a full 16-player squad before H2H scoring tests.

**Only one admin is required for QA** — extra admins are optional for testing promote/demote.

### 2.4 How to record results

For each test case:

- **Pass** — works exactly as expected  
- **Fail** — wrong behaviour, error message, or crash (log details in Section 13)  
- **Blocked** — cannot test yet (e.g. need admin action first)  
- **N/A** — not applicable to your test session  

Suggested order: **Section 4 → 5 → 6 → 7 → 8**, then admin sections **9–10**, then playoffs **11** if time allows.

---

## 3. Friend test (manager only, no scoring)

For someone testing as an ordinary manager. Admin, scoring, matchups and playoffs are left out.

**Login**

| | |
|---|---|
| Site | https://draft-day-umber.vercel.app |
| Email | `friend.tester@example.com` |
| Password | Sent privately. This repo is public, so never write it here. |
| Team | Friend Tester (not an admin, and not in the season) |

**Don't press Delete account.** It permanently removes the test login.

Use a computer for steps 1 to 10 and a phone for step 11.

| # | Test | What to do | Result |
|---|------|------------|--------|
| 1 | TC-A03 | Sign in, sign out and try a wrong password | |
| 2 | TC-A02 | Sign-up mistakes. No account should be created | |
| 3 | TC-S06 | Search, filter and sort players | |
| 4 | TC-S01, TC-S02 | Build, discard, save and reload a full squad | |
| 5 | TC-S03 | Spend up to the salary cap | |
| 6 | TC-S05 | Captain and vice-captain | |
| 7 | TC-S04, TC-T01 | Swap a player, then try one in the wrong position | |
| 8 | TC-M02, TC-M03 | Free agents and player pages. Points and history are empty for now | |
| 9 | TC-M04 | Trade history | |
| 10 | TC-M05, TC-R01 (step 1), TC-R02 | Open every page, and read Rules as if you were new. Then add `/admin` to the site address: you should be sent back to My Team | |
| 11 | TC-M05 on a phone | Open every page, then tap a squad slot, pick a player from the list that slides up, and save | |

Standings, Matchups and Playoffs only show "no schedule yet" style messages until the season starts.

Try to break things. If something is confusing or ugly, report that too, even if it works. Use the template in Section 13.

---

## 4. Authentication & access

### TC-A01 — Sign up (new manager)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Open `/login` | Sign-in / sign-up form loads |
| 2 | Switch to **Sign up** | Team name, email, password fields appear |
| 3 | Enter team name (2–30 chars), valid email, password 8+ chars | No validation error |
| 4 | Submit | Account created; redirected to `/my-team` |
| 5 | Check navbar | Shows your **team name** |

**Pass / Fail / Notes:** _______________

### TC-A02 — Sign up validation (negative)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Try team name with 1 character | Error shown |
| 2 | Try invalid email (`notanemail`) | Error shown |
| 3 | Try password with 7 characters | Error shown |
| 4 | Try duplicate team name (second account) | Error — name already taken |

**Pass / Fail / Notes:** _______________

### TC-A03 — Login / logout

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Press **Account**, then **Log out** | Redirected to `/login` |
| 2 | Log in with correct email + password | Success; navbar shows team name |
| 3 | Log in with wrong password | “Invalid email or password” (no crash) |
| 4 | Visit `/squad` while logged out | Redirected to login |

**Pass / Fail / Notes:** _______________

### TC-A04 — Admin access

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Log in as **QA Admin** | **Admin** link visible in navbar |
| 2 | Log in as **Manager 1** | No Admin link |
| 3 | Non-admin visits `/admin` directly | Redirected away (not admin panel) |
| 4 | QA Admin promotes Manager 2 to **Admin** (League members) | Manager 2 sees Admin after log out/in |
| 5 | QA Admin demotes Manager 2 | Manager 2 loses Admin link after log out/in |
| 6 | Try to demote the **last** admin | Error — cannot remove last admin |

**Pass / Fail / Notes:** _______________

### TC-A05 — H2H team selection (admin)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Admin → **League members** | All registered teams listed with H2H + Admin toggles |
| 2 | Exclude **Manager 4** (or one team) | Status **Excluded**; count of selected teams drops |
| 3 | Open `/standings` before schedule | Message reflects selected team count (not all registered) |
| 4 | Try to exclude teams until fewer than **2** selected | Blocked with clear error |
| 5 | After schedule exists, try toggling participation | Blocked until tournament reset |
| 6 | After schedule exists, sign up a new team | New team is **Excluded** in League members and absent from standings |

**Pass / Fail / Notes:** _______________

---

## 5. Squad builder (`/squad`)

Player prices run from 4 to 12 credits, based on past T20 results.

Default rules: **120 credits · 16 players · 1 WK · 5 BAT · 5 BOWL · 1 FLEX · 4 BENCH**. All-rounders (AR) can fill BAT or BOWL slots.

### TC-S01 — Initial squad build

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Open `/squad` on a new account | Empty slots; transfer banner says **Initial squad build** |
| 2 | Click a slot, then pick a player from pool | Player appears in slot; budget updates |
| 3 | Fill all **16** slots within **120 credits** | Budget remaining ≥ 0; squad count 16/16 |
| 4 | Click **Save squad** | Success message; unsaved banner disappears |
| 5 | Refresh page | Saved squad persists |

**Pass / Fail / Notes:** _______________

### TC-S02 — Save / Discard draft flow

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Change one player (swap or clear + pick) | **Unsaved squad changes** bar appears with Save / Discard |
| 2 | Click **Discard** | Reverts to last saved squad |
| 3 | Change again, click **Save squad** | Changes persist after refresh |

**Pass / Fail / Notes:** _______________

### TC-S03 — Salary cap enforcement

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Pick expensive players until the budget runs low | Budget card goes down with each pick |
| 2 | Look for a player who costs more than what's left | Shows **Over budget** and can't be picked |

**Pass / Fail / Notes:** _______________

### TC-S04 — Role slot validation

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Put a bowler in the WK slot and save | “can't fill the WK slot” message. Nothing is saved and your picks stay on screen |
| 2 | Place an AR in a BAT or BOWL slot | Allowed |
| 3 | Save full valid squad | Success |

**Pass / Fail / Notes:** _______________

### TC-S05 — Captain & vice-captain

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Set **C** and **VC** on two different filled slots | Badges show on squad |
| 2 | Save and open `/my-team` | C / VC badges visible there too |
| 3 | Press **Vice** on your captain | The captain mark moves off, so one player is never both |

**Pass / Fail / Notes:** _______________

### TC-S06 — Player pool filters & stats

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Use **role** and **franchise** filters | Pool narrows correctly |
| 2 | Use **search** by player name | Matching players only |
| 3 | Change **sort** (price, points, form) | List re-orders |
| 4 | Check pool rows | Show price, role, stats, **form badge** (In form / Average / Out of form) where data exists |
| 5 | Locked players (if admin set lock times) | Greyed out / not selectable |

**Pass / Fail / Notes:** _______________

### TC-S07 — Transfer (swap) in squad builder

*Requires H2H schedule generated and transfer window open — see Section 8.*

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | With window open, swap one player for another | Unsaved changes; budget adjusts (refund in, deduct out) |
| 2 | Save squad | Swap saved; `/trades` shows new entry |
| 3 | Exceed free trade limit | Error explaining limit / banked trades |

**Pass / Fail / Notes:** _______________

---

## 6. Manager pages (read-only & browsing)

### TC-M01 — My Team (`/my-team`)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Open `/my-team` | Squad split into Playing XI + Bench |
| 2 | Check summary cards | Squad count, budget remaining, transfer window status |
| 3 | Player rows | C/VC badges, overseas badge where applicable, season points |
| 4 | Click **Edit squad** | Goes to `/squad` |

**Pass / Fail / Notes:** _______________

### TC-M02 — Free agents (`/free-agents`)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Open page | Full player pool loads |
| 2 | Apply filters (role, franchise, overseas) | Results update |
| 3 | Sort by form / points / price | Order changes |
| 4 | Transfer window banner | Shows initial build / open / closed / playoff mode |
| 5 | Lock countdown | Shows on cards when lock times exist |
| 6 | Click a player name | Opens `/player/[id]` profile |

**Pass / Fail / Notes:** _______________

### TC-M03 — Player profile (`/player/[id]`)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Open a player from free agents | Name, role, franchise, price, form badge |
| 2 | Season stats | Points and matches (if admin has scored fixtures) |
| 3 | Match history table | Rows after mock scores submitted |
| 4 | Back link | Returns to free agents |

**Pass / Fail / Notes:** _______________

### TC-M04 — Trade history (`/trades`)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Open `/trades` after building a squad | Added players listed with timestamps. Swaps are only listed once the season starts |
| 2 | Filter by round (if schedule exists) | Entries filter correctly |
| 3 | Transfer window summary | Matches squad builder / free agents |

**Pass / Fail / Notes:** _______________

### TC-M05 — Navigation

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Click each navbar link while logged in | My Team, Squad, Free agents, Trades, Standings, Playoffs, Matchups, Rules all load without error |
| 2 | Mobile menu (narrow screen) | All links accessible |

**Pass / Fail / Notes:** _______________

---

## 7. League & head-to-head

### TC-L01 — Generate schedule (admin)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Ensure **≥ 2 teams selected for H2H** (League members) | Standings shows selected count |
| 2 | **QA Admin** opens `/standings` | **Generate schedule** button visible |
| 3 | Click **Generate schedule** | Success message with round + matchup counts |
| 4 | Standings table | **Participating** teams only; excluded teams not in table |
| 5 | Open `/matchups` | Round selector + matchups for round 1 |

**Pass / Fail / Notes:** _______________

### TC-L02 — Matchups page (`/matchups`)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Select different rounds | Matchups update |
| 2 | Find your team’s matchup | Highlighted or easy to spot |
| 3 | Before round scored | Result shows “Scheduled” |
| 4 | **View opponent** (if offered) | Hidden or blocked until match starts (per lock rules) |

**Pass / Fail / Notes:** _______________

### TC-L03 — Standings updates after scoring

*Requires admin to score a fixture and recalculate — Section 10.*

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | After round 1 recalculated | W/D/L and points update for involved teams |
| 2 | Win = 2 pts, Draw = 1, Loss = 0 | Correct per matchup result |
| 3 | Top-4 line | Visible on standings when ≥ 4 teams and schedule live |

**Pass / Fail / Notes:** _______________

---

## 8. Transfers & locks

Default trade rules: **3 free trades per H2H round**, max **10 banked**, **8 playoff trades (0 free)**. Admin can change these under `/admin`.

### TC-T01 — Initial build (no trade limits)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Before the schedule exists, swap a player and save | Saved. Swaps are unlimited |
| 2 | After the schedule exists and 16 are saved | Trade limits apply |

**Pass / Fail / Notes:** _______________

### TC-T02 — Lock times (admin sets, manager sees)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Admin adds lock time for a franchise (Section 9) | Saved in admin Locks section |
| 2 | Manager opens `/free-agents` | Countdown on affected players |
| 3 | Manager tries to transfer a locked player | Blocked with clear message |
| 4 | After lock time passes | Player transferable again (if window open) |

**Pass / Fail / Notes:** _______________

### TC-T03 — Free trade banking

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Use fewer than 3 free trades in a round | Unused trades may bank (check `/trades` for banking entry) |
| 2 | `/my-team` or squad builder | Shows banked count when applicable |
| 3 | Exceed 10 banked (if testable) | Further banking prevented |

**Pass / Fail / Notes:** _______________

---

## 9. Admin panel (`/admin`)

**Admin only.** Page should load without database errors (single bootstrap load).

### TC-AD01 — Dashboard loads

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | **QA Admin** opens `/admin` | Current state: season, status, team count, schedule, transfer counts |
| 2 | **League members** section at top | Lists test users; admin + H2H toggles work |
| 3 | Scroll full page | League settings, trade rules, squad structure, tournament, playoffs, scoring, audit, players, locks all render |
| 4 | No red error banner | e.g. no “column does not exist” or “max clients reached” |

**Pass / Fail / Notes:** _______________

### TC-AD01b — League members

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | View table | Team, manager email, **H2H**, **Admin** columns |
| 2 | Toggle **Admin** on a manager | Success message; audit still loads |
| 3 | Toggle **In season** / **Excluded** | Success (only when no schedule) |
| 4 | Refresh page | Bootstrap reload; changes persist |

**Pass / Fail / Notes:** _______________

### TC-AD02 — League settings

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Change season label | Saves successfully |
| 2 | Change salary cap (e.g. 120 → 100) | Saves; squad builder reflects new cap |
| 3 | Change max teams | Saves (2–12 range) |

**Pass / Fail / Notes:** _______________

### TC-AD03 — Trade rules

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | View current rules | Free per round, max banked, playoff allowance shown |
| 2 | Edit and save | Success message |
| 3 | Reset to defaults | Restores 3 / 10 / 8 defaults |

**Pass / Fail / Notes:** _______________

### TC-AD04 — Squad structure

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | View slot counts | WK/BAT/BOWL/FLEX + bench totals |
| 2 | Change a slot count and save | Persists (note: changing mid-season may confuse testers — use carefully) |

**Pass / Fail / Notes:** _______________

### TC-AD05 — Tournament reset / regenerate

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | **Reset tournament** (without clearing transfers) | Schedule cleared; squads kept |
| 2 | **Regenerate schedule** | New round-robin from current teams |
| 3 | Optional: reset **with** clear transfers | Trade history cleared; banking reset |

**Pass / Fail / Notes:** _______________

### TC-AD06 — Player prices

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Search for a player | Found in list |
| 2 | Change individual price and save | Updates in free agents / squad pool |
| 3 | Bulk adjust by % (optional filter by role) | Multiple prices update |
| 4 | Deactivate / activate player | Inactive hidden from pool (unless admin includes inactive) |

**Pass / Fail / Notes:** _______________

### TC-AD07 — Audit log

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Teams table | Each team: H2H yes/no, budget, banked trades, squad size, transfer count |
| 2 | Recent transfers | Player in/out names, round, free-trade flag |
| 3 | Trade log | Actions listed (transfer, squad_pick, round_banking, etc.) |
| 4 | Refresh | Reloads without error |

**Pass / Fail / Notes:** _______________

### TC-AD08 — Lock times

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Select fixture + franchise | Form populated |
| 2 | Set lock datetime and save | Appears in lock times list |
| 3 | Delete a lock time | Removed from list |

**Pass / Fail / Notes:** _______________

### TC-AD09 — Scoring rules config

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | View batting / bowling / fielding point values | CPL-style defaults |
| 2 | Change a value and save | Persists |
| 3 | Reset to defaults | Restores CPL defaults |

**Pass / Fail / Notes:** _______________

---

## 10. Scoring & H2H results (admin workflow)

This simulates real match data until Phase 9 (live sync) ships.

### TC-SC01 — Submit mock fixture scores

**Prerequisite:** At least two managers with saved squads; note **player UUIDs** from `/free-agents` (inspect link URL) or player profile.

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Admin → **Scoring (testing)** section | JSON textarea + round number field |
| 2 | Set round number to `1` | |
| 3 | Paste JSON (example below), replacing `PLAYER_UUID` with real IDs from your pool | |
| 4 | Click **Submit fixture scores** | Success message |
| 5 | Open `/player/[id]` for a scored player | Match appears in history; season points updated |

**Example JSON:**

```json
{
  "externalFixtureId": 900001,
  "localTeamName": "Team A",
  "visitorTeamName": "Team B",
  "entries": [
    {
      "playerId": "REPLACE_WITH_PLAYER_UUID",
      "featuredInXi": true,
      "stats": {
        "runs": 45,
        "ballsFaced": 30,
        "fours": 4,
        "sixes": 1
      }
    },
    {
      "playerId": "REPLACE_WITH_ANOTHER_UUID",
      "featuredInXi": true,
      "stats": {
        "wickets": 2,
        "overs": 4,
        "runsConceded": 28,
        "maidens": 0
      }
    }
  ]
}
```

**Pass / Fail / Notes:** _______________

### TC-SC02 — Recalculate H2H round

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | After scoring fixtures linked to round 1 | |
| 2 | Admin clicks **Recalculate round** (round 1) | Success message |
| 3 | Open `/matchups?round=1` | Matchups show win/loss/draw and scores |
| 4 | Open `/standings` | Table updated |
| 5 | Open `/my-team` | Season points reflect scored players |

**Pass / Fail / Notes:** _______________

### TC-SC03 — Auto-sub & captain multiplier (spot check)

Design intent (hard to eyeball without known lineups):

- Starter who plays **no match in the round** → highest-scoring **bench** player who **did** play substitutes in  
- Captain gets **2×** base points; vice-captain **1×** (no extra VC bonus beyond base)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Score a fixture where a starter has `featuredInXi: false` but a bench player has stats | H2H round recalc completes without error |
| 2 | Captain scored in fixture | Their H2H contribution higher than same stats on non-captain |

**Pass / Fail / Notes:** _______________

---

## 11. Playoffs (optional — needs 4+ teams & completed regular season)

IPL format: **Q1** (#1 vs #2) · **Eliminator** (#3 vs #4) · **Q2** · **Final**.

### TC-P01 — Start playoffs

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | ≥ 4 teams, regular season matchups completed | Admin sees **Start playoffs** on `/standings` or `/admin` |
| 2 | Click **Start playoffs** | Success; bracket created |
| 3 | Open `/playoffs` | Q1 and Eliminator shown with correct seeds |
| 4 | Standings | Top-4 cut line visible before playoffs |

**Pass / Fail / Notes:** _______________

### TC-P02 — Bracket advancement

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Admin scores playoff round fixtures | |
| 2 | Admin recalculates that round | |
| 3 | Refresh `/playoffs` | Q2 / Final slots fill with winners/losers automatically |
| 4 | Playoff matchup ends level | Higher seed wins and the bracket advances |

**Pass / Fail / Notes:** _______________

### TC-P03 — Playoff transfers

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | During playoffs, open squad builder | Banner shows playoff trade allowance (default 8, 0 free) |
| 2 | Make transfers up to limit | Allowed |
| 3 | Exceed limit | Blocked |

**Pass / Fail / Notes:** _______________

---

## 12. Rules page and retired pages

### TC-R01 — Rules (`/rules`)

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Open page while logged in | Squad, scoring, trades and playoff rules shown |
| 2 | Admin changes a scoring value, then reload `/rules` | New value shown |

**Pass / Fail / Notes:** _______________

### TC-R02 — Retired daily-pick pages

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | Open `/matches` | Redirects to `/my-team` |
| 2 | Open `/leaderboard` | Redirects to `/standings` |

**Pass / Fail / Notes:** _______________

---

## 13. Bug report template

Copy this block when filing issues:

```
**Tester:** 
**Date:** 
**URL:** https://draft-day-umber.vercel.app
**Browser / device:** 
**Account (team name):** 
**Admin?** Yes / No

**Test case ID:** (e.g. TC-S02)

**Steps to reproduce:**
1. 
2. 
3. 

**Expected:** 

**Actual:** 

**Screenshot / screen recording:** (attach if possible)

**Console errors:** (F12 → Console, if any)
```

---

## 14. Known limitations (not bugs)

| Item | Status |
|------|--------|
| Live CricAPI fixture / score sync | **Not built** (Phase 9) |
| Automatic lock times from real matches | Manual admin entry only |
| Multi-league public signup | Single shared league only |
| Real-money / payments | Out of scope |
| Mobile native app | Out of scope |

---

## 15. Quick smoke test (15 minutes)

For a fast sanity check before a full pass:

1. ☐ Bootstrap test users (Section 2.3): **1 admin** + **3 managers** selected for H2H  
2. ☐ Sign up + log in as QA Admin and Manager 1  
3. ☐ Build and **save** full 16-player squad under cap  
4. ☐ Set captain & vice-captain  
5. ☐ Browse free agents + open one player profile  
6. ☐ Admin: page loads without errors; **League members** toggles work  
7. ☐ Admin: generate schedule (≥ 2 **selected** teams)  
8. ☐ View standings + matchups  
9. ☐ Admin: submit one mock fixture + recalculate round 1  
10. ☐ Confirm standings / my-team points updated  
11. ☐ Check trade history after a swap  
12. ☐ Mobile `/squad`: tap slot → bottom-sheet player picker opens  

---

## 16. Sign-off

| Tester | Date | Build / URL tested | Overall result |
|--------|------|-------------------|----------------|
| | | v0.12.0 · production | ☐ Pass ☐ Fail |
| | | | ☐ Pass ☐ Fail |
| | | | ☐ Pass ☐ Fail |

**Blocking issues found:**

1. 
2. 
3. 

**Recommendation:** ☐ Ready for wider beta · ☐ Needs fixes first

---

*Questions? Contact the league commissioner / repo owner.*
