# Draft Day test plan

Draft Day is a private fantasy cricket league. You pick a 16-player squad under a salary cap, then play other managers head to head each round. This checklist covers everything a manager can do before the season starts.

## Your login

| | |
|---|---|
| Site | https://draft-day-umber.vercel.app |
| Email | `friend.tester@example.com` |
| Password | Sent to you privately |
| Team name | Friend Tester |

**Don't press Delete account.** It permanently removes this login.

## Before you start

- Do the tests in order. Use a computer for tests 1 to 10 and a phone for test 11.
- Mark each one **Works**, **Problem** or **Skipped**, and add a note if anything was off.
- Try to break things. If something is confusing or ugly, that counts too, even if it works.

## Tests

### 1. Signing in

**Do this**

1. Open the site while signed out, then go to /squad.
2. Try signing in with a wrong password.
3. Sign in with the right one.

**What should happen**

- You're sent to the sign-in page.
- You see “Invalid email or password”.
- You land on My Team, with the team name Friend Tester at the top (in the menu on a phone).

**Result:**

**Notes:**

### 2. Sign-up mistakes

**Do this**

1. Sign out using the Account button, then open the Sign up tab.
2. Try a one-letter team name.
3. Try an email with no @ sign.
4. Try a 7-character password.
5. Try the team name Friend Tester with any other email and a long password.

**What should happen**

- Each try is refused with a clear message, and no account is created. The last one says the team name is already taken.

**Result:**

**Notes:**

### 3. Finding players

**Do this**

1. Sign back in, open Squad builder and click an empty slot.
2. Search for a player by name.
3. Filter by role, then by team, then change the sort order.
4. Clear the search and filters.

**What should happen**

- The list changes to match each time.
- Each player shows a role, a team and a price.
- Prices differ from player to player, from 4 to 12 credits. Better players should cost more.

**Result:**

**Notes:**

### 4. Building a squad

**Do this**

1. Pick a few players, then press Save squad before you've finished.
2. Press Discard.
3. Fill all 16 slots: 1 WK, 5 BAT, 5 BOWL, 1 FLEX and 4 bench. AR players (all-rounders) can go in BAT or BOWL, and FLEX and bench take anyone.
4. Press Save squad, then reload the page.

**What should happen**

- The early save is refused and says how many more players you need.
- Discard takes you back to your last saved squad.
- The full squad saves and is still there after the reload.

**Result:**

**Notes:**

### 5. The salary cap

**Do this**

1. Clear most of your squad without saving.
2. Fill the slots with the most expensive players you can.
3. Press Discard when you're done.

**What should happen**

- The Budget box goes down with each pick.
- Once you can't afford a player, they show “Over budget” and can't be picked.
- You can't fill all 16 slots with top players, so you have to mix in cheaper ones. Note whether that felt too easy, too hard or about right.
- Starting prices come from past T20 results. Note any that look badly wrong for a player you know.

**Result:**

**Notes:**

### 6. Captain and vice-captain

**Do this**

1. Choose a captain and a different vice-captain, then save.
2. Now press Vice on your captain.
3. Press Discard, then open My Team.

**What should happen**

- Your picks are marked C and VC.
- One player can't be both, so the captain mark moves off.
- My Team shows the C and VC you saved, your budget left, and your squad value out of 120.

**Result:**

**Notes:**

### 7. Swapping players

**Do this**

1. With a full squad saved, replace one player and save.
2. Then put a bowler in the wicketkeeper slot and save.

**What should happen**

- The first swap saves. Before the season starts, swaps are unlimited.
- The second is refused with a “can't fill the WK slot” message. Your picks stay on screen and nothing is saved.

**Result:**

**Notes:**

### 8. Free agents and player pages

**Do this**

1. Open Free agents and try the search, filters and sort. Press Apply if the list doesn't change.
2. Click a player's name.

**What should happen**

- The list matches what you chose, and your own players are marked “Your squad”.
- The player page opens, with one starting price under Price history. Points and match history are empty because nothing has been scored.
- There are no green or red price arrows yet. They appear after the first round.

**Result:**

**Notes:**

### 9. Trade history

**Do this**

1. Open Trades.

**What should happen**

- The players you added are listed with the date and time. Swaps made before the season aren't listed.

**Result:**

**Notes:**

### 10. The other pages

**Do this**

1. Open Standings, Matchups, Playoffs and Rules.
2. Read the Rules page as if you were new to the league, especially Player prices.
3. Type /admin on the end of the site address.

**What should happen**

- Every page opens without an error. The first three say there's no schedule yet.
- The rules make sense. Note anything you had to read twice.
- After reading Player prices, you can explain why a price goes up or down, and what happens if your squad goes over the cap.
- You're sent back to My Team, because this isn't an admin account.

**Result:**

**Notes:**

### 11. On a phone

**Do this**

1. Sign in on your phone and open each page from the bottom bar and the menu.
2. In Squad, tap a slot, pick a different player and save.

**What should happen**

- Nothing is cut off or too small to tap.
- A player list slides up from the bottom, and your change saves.

**Result:**

**Notes:**

## If something goes wrong, send

- Which test it was, and what you did just before
- What you expected, and what happened instead
- Your device and browser, plus a screenshot if you can

## Not part of this test

These need a season schedule, match data or an admin account:

- Points, scoring and results
- Round matchups, playoffs and trade limits
- Player prices going up and down, which starts after the first round
- Player form, match history and lock countdowns
- The admin pages
