# Bug report

Bugs found in the code, with the proof, the cause, the fix and a before/after comparison. Same layout as the [performance report](../missions/performance.md). Screenshots are in [screens/](screens/).

## Summary

| Bug | Issue | Status | Outcome |
| --- | --- | --- | --- |
| Hardcoded localStorage keys | [#32](https://github.com/0x11semprez/codewash/issues/32) (DEBT-009) | Fixed (PR [#70](https://github.com/0x11semprez/codewash/pull/70)) | One file lists every key, and a migration moves old data |
| Switching profile mixes two profiles | [#103](https://github.com/0x11semprez/codewash/issues/103) | Fixed (PR [#108](https://github.com/0x11semprez/codewash/pull/108)) | Each profile keeps its own stats, border and border color |
| Corrupted save crashes the game | [#41](https://github.com/0x11semprez/codewash/issues/41) (DEBT-018) | Fixed (PR [#58](https://github.com/0x11semprez/codewash/pull/58), [#66](https://github.com/0x11semprez/codewash/pull/66)) | Not detailed here yet |
| Bottom of the screen cut on short windows | [#104](https://github.com/0x11semprez/codewash/issues/104) | Fixed (PR [#109](https://github.com/0x11semprez/codewash/pull/109)) | The page, the cards and the battle card fit the window height |
| `perfectMemoryGames` never incremented | [#37](https://github.com/0x11semprez/codewash/issues/37) (DEBT-014) | Fixed, PR pending | A memory game won without a mismatch is counted, and "Perfectionist" can be unlocked |
| Reading word covers the mic status, long words break anywhere | [#105](https://github.com/0x11semprez/codewash/issues/105) | Fixed, PR pending | Every word fits its box on at most two lines, and the mic status has its own row |
| Missing theme images | [#53](https://github.com/0x11semprez/codewash/issues/53) (DEBT-021) | Fixed | Themes mission (#21), not merged yet |
| Spy memory "match" sound lasts 5 seconds | [#106](https://github.com/0x11semprez/codewash/issues/106) | Fixed (PR [#110](https://github.com/0x11semprez/codewash/pull/110)) | The sound lasts 0.6 s and is as loud as in the other themes |
| Docker build fails on `npm ci` | [#54](https://github.com/0x11semprez/codewash/issues/54) (DEBT-022) | Open | Not started |
| Music only starts with the first battle | [#107](https://github.com/0x11semprez/codewash/issues/107) | Fixed, PR pending | The music starts on the first click, touch or key press anywhere |

Only the bugs with a section below are documented in detail. Every figure and screenshot says how it was produced.

---

## Issue #106: Spy memory "match" sound lasts 5 seconds

### Problem

In the memory game, every pair found plays the theme's `match` sound. In the Spy theme, `public/assets/themes/spy/sounds/match.ogg` was a loud, continuous 5-second clip. Several pairs in a row stacked several copies of it.

### Steps to reproduce

1. Open the game, click the sparkles icon (top left) and choose the Spy theme (the dark city picture). Close the panel.
2. Turn the carousel to the memory card ("MATCH!") and click it to start the game.
3. Turn two cards that are the same, and listen to the sound after the pair is found. Find several pairs in a row.
4. To check the length without listening, run this in the Console:
   ```js
   const a = new Audio('assets/themes/spy/sounds/match.ogg'); a.onloadedmetadata = () => console.log(a.duration)
   ```

**Expected:** a short sound, like the other themes (0.2 to 1 second).
**Actual:** the sound lasts 5 seconds (the Console prints `5`), it is loud over the whole clip, and several pairs in a row overlap.

| `match` sound | Duration |
| --- | --- |
| Spy | 5.00 s |
| Space | 0.95 s |
| Ocean | 0.70 s |
| Idols | 0.28 s |
| Blocks / Monsters | 0.19 s |

### Measures

Durations read from the Ogg files, volumes measured with ffmpeg (`volumedetect`).

| `match` sound | Duration | Mean volume |
| --- | --- | --- |
| Spy, before the fix | 5.00 s | -7.1 to -8.2 dB over the whole clip |
| Spy, after the fix | 0.60 s | -13.2 dB |
| Blocks | 0.19 s | -12.6 dB |
| Space | 0.95 s | -11.5 dB |
| Idols | 0.28 s | -20.0 dB |
| Ocean | 0.70 s | -21.3 dB |

**Waveform before the fix (5 seconds shown): loud from start to end.**

![Waveform of the Spy match sound before the fix](screens/issue-106-1-before-spy-match-sound.png)

**Waveform after the fix (same 5-second scale): 0.6 s with a fade-out.**

![Waveform of the Spy match sound after the fix](screens/issue-106-2-after-spy-match-sound.png)

### Fix

| Change | File |
| --- | --- |
| The clip is cut to its first 0.6 s, with a 0.2 s fade-out and 5 dB less volume (ffmpeg, Ogg Vorbis). The sound is CC0 (Kenney), so it can be changed | `public/assets/themes/spy/sounds/match.ogg` |
| The credits say the clip was shortened | `docs/features/themes.md` |

### Tests

| Test (`themeSounds.test.js`) | What it protects |
| --- | --- |
| Every theme has a `match` and a `mismatch` sound of at most one second | A long pair sound cannot come back, in Spy or in a new theme |

The Spy test failed before the fix and passes after; the 11 other sounds already passed.

### Limits

- The test checks the duration, not the volume.
- The new clip is the first 0.6 s of the original. It was checked by measure only (duration, volume, waveform), so it should be listened to in the game before merging.

---

## DEBT-009: hardcoded localStorage keys

### Problem

The game saves everything in the browser `localStorage`. The progress of each profile (levels, XP, theme, stats) is stored under a key such as `heroSkills_v23_p1` (`p1` is the profile number). The `v23` is a version number: when the format of the save changes, the key must change too.

Before the fix, key names were typed by hand in three files:

| File | Keys typed in the file |
| --- | --- |
| `src/hooks/useGameState.js` | `heroSkills_v23`, `currentProfile_v1`, `heroProfileNames_v1`, `heroParentStatus_v1`, `borderEffect_p`, `borderColor_p` |
| `src/utils/preloadStartupAssets.js` | `currentProfile_v1`, `heroSkills_v23` (a copy of the names above) |
| `src/components/PhantomEvent.jsx` | `phantomEvent_lastSpawn_v1` |

That is 21 occurrences. Two consequences:

1. **Silent data loss.** If a developer changes `v23` to `v24` in one place, the game looks for a key that does not exist, finds nothing and starts a new game. The old save stays in the browser, unused, and the player sees no error.
2. **Two files that must stay identical.** The loading screen reads the theme with its own copy of the key. If only one copy is updated, the loader preloads the wrong theme.

### Reproduction

The key rename is simulated in the browser: the save is moved from `heroSkills_v23_p1` to `heroSkills_v24_p1`, which is what the game sees after a rename in the code. Screenshots taken with the production build in headless Chromium, with a save built for the test.

**1. A player has a save: levels 22, 26, 31 and 42.**

![A save with levels 22, 26, 31 and 42](screens/debt-009-1-save-with-levels.png)

**2. The key is renamed without a migration: every skill is back to level 1.**

![After the key rename, all levels are back to 1](screens/debt-009-2-after-key-rename-data-lost.png)

The old save is still in `localStorage` under `heroSkills_v24_p1`, but nothing reads it. The game also wrote a new empty save under `heroSkills_v23_p1`.

### Fix

| Change | File |
| --- | --- |
| Every key name lives in one list (`STORAGE_KEYS`, `skillsKey(id)`, `borderEffectKey(id)`, `borderColorKey(id)`); the other files import it | `src/services/storageKeys.js` |
| `migrateKey(oldKey, newKey)` moves a saved value to a new key, never overwrites a value already saved under the new key, and does not crash if the storage is unavailable | `src/services/storageKeys.js` |
| `migrateStorage()` runs once at startup, before the game reads its saves. To rename a key in the future, add the old and new names there | `src/main.jsx` |
| The save of the original game (`heroSkills_v23`, no profile number) was read by three separate fallbacks. It is now moved to profile 1 by the migration, and the fallbacks are removed | `useGameState.js`, `preloadStartupAssets.js` |

**3. After the fix: the save under the original key is moved at startup and the levels are kept.**

![After the migration, the levels 22, 26, 31 and 42 are back](screens/debt-009-3-after-fix-save-migrated.png)

In this run, the storage held only `heroSkills_v23` before the reload. After the reload it held only `heroSkills_v23_p1`, with the same levels.

### Before and after

| | Before | After |
| --- | --- | --- |
| Files that type a key name | 3 | 0 (only `storageKeys.js`) |
| Occurrences of a key name outside the list | 21 | 0 |
| Fallbacks for the original save | 3 | 0 (one migration) |
| Renaming a key | Silent loss of the save | Add one line to `migrateStorage()` |

### Tests

| Test (`src/__tests__/storageKeys.test.js`) | What it protects |
| --- | --- |
| Key names | The names saved on players computers do not change by accident |
| `migrateKey` | Moves the value, does nothing when empty, never overwrites, survives a blocked storage |
| `migrateStorage` | The original save moves to profile 1 |
| Rename scenario | Loses the save without a migration, keeps it with one |
| Source scan | No file except `storageKeys.js` types a key name |

### Limits

- The bug is a risk, not a visible failure today: nothing is lost until a key is renamed. The screenshot simulates the rename.
- `migrateStorage()` knows one migration only (the original save). A future rename needs its own line.
- The migration moves keys, not the shape of the saved data. A change in the structure of a save needs its own conversion.
- The screenshots use a headless browser and a save built for the test, not a real player save.

## Issue #107: music only starts with the first battle

### Problem

The background music was started by `startBattle` only (`useBattle.js` calls `startBGM` from `useAudio`). On the main screen the game stayed silent, even after clicks, until the player launched a battle. Browsers refuse to play audio before a user gesture, but any click on the page is enough.

### Steps to reproduce

1. Open the game (or reload the page). Do not start any battle. Check that your computer volume is on and that the music volume in the settings is not 0.
2. Click anywhere on the background of the main screen, or press a key. Wait a few seconds.
3. Then click the action button of the centre card to start a battle.

**Expected:** the music starts after the first click or key press, because that is the first moment a browser allows sound.
**Actual:** nothing plays after step 2. The music starts only in step 3, with the first battle.

Without any click, no music is expected: browsers block audio before a user gesture.

### Reproduction

Production build in headless Chromium, new save. Every call to `play()` on an audio element is recorded. The page is loaded, then the background is clicked once (no battle).

| | Before the fix | After the fix |
| --- | --- | --- |
| Music started at load | none | none (the browser would block it) |
| Music started by the first click on the background | none | `music/flowerbed-fields.mp3` |

There is no screenshot: the change is a sound.

### Fix

| Change | File |
| --- | --- |
| `useAudio` listens once for the first `pointerdown` (mouse or touch) or `keydown` on the page and starts the music, then stops listening. `startBattle` still starts it too, and starting twice does nothing | `src/hooks/useAudio.js` |

### Tests

| Test (`hooks/smallHooks.test.js`) | What it protects |
| --- | --- |
| First click | The music starts once, and later clicks or keys do not restart it |
| First key press | A keyboard player gets the music too |
| Music already playing | Nothing is started again |
| After unmount | No listener stays on the page |

Two of these tests failed before the fix and pass after.

### Limits

- The music starts on the first gesture even if it is a click on the settings, for example to lower the music volume first.

---

---

## Issue #105: reading word covers the mic status, long words break anywhere

### Problem

In the reading game, the word is shown at a fixed size (`clamp(1rem, 8vw, 2.5rem)`, so 40 px in the game) whatever its length, and the microphone status ("Mic Off", "Mic not available", "Listening...") was placed over the bottom of the box (`absolute bottom-1`).

- From difficulty 6 (words of 8 to 10 letters), the word fits on one line but touches and covers the mic status.
- At difficulty 7 the game picks a very long word on purpose (`FUNNY_LONG_WORDS`, 21 to 45 letters). At 40 px it broke anywhere, on 2 to 4 lines, and covered the status.

### Steps to reproduce

1. Open the game and the Console (F12). This sets the reading skill of profile 3 to level 140, difficulty 7, and reloads. It replaces the save of profile 3, so use a test profile:
   ```js
   localStorage.setItem('currentProfile_v1','3'); localStorage.setItem('heroSkills_v23_p3', JSON.stringify({theme:'blocks', skills:{reading:{level:140, difficulty:7}}})); location.reload()
   ```
2. On the centre card (Reading), click "ENCHANT!" to start a battle.
3. Look at the word and at the line "Mic Off" under it. Click "Skip / Manual Success" several times to see other words.
4. To see difficulty 6, run the same line with `difficulty:6` instead of `7`.

**Expected:** every word fits its box, and "Mic Off" stays readable under the word.
**Actual:** measured in the production build, at 40 px for every word:

| Word | Result |
| --- | --- |
| CROCODILE (difficulty 6) | one line, but it touches and covers "Mic Off" |
| HIPPOPOTOMONSTROSESQUIPPEDALIOPHOBIA (difficulty 7) | cut anywhere on 3 lines, covers "Mic Off" |
| PSEUDOPSEUDOHYPOPARATHYROIDISM (difficulty 7) | cut anywhere on 3 lines, covers "Mic Off" |

### Reproduction

Production build in headless Chromium, "Blocks" theme, reading skill at level 135, difficulty 6 then 7, fixed random seed.

| Word | Before | After |
| --- | --- | --- |
| CROCODILE (difficulty 6) | 40 px, 1 line, covers the mic status | 40 px, 1 line, status below |
| HIPPOPOTOMONSTROSESQUIPPEDALIOPHOBIA (difficulty 7) | 40 px, 3 lines cut anywhere, covers the status | 25 px, 2 lines split once with a hyphen, status below |
| PSEUDOPSEUDOHYPOPARATHYROIDISM (difficulty 7) | 40 px, 3 lines cut anywhere, covers the status | 29 px, 2 lines split once with a hyphen, status below |

**Before the fix, difficulty 6: "Mic Off" touches the bottom of the word.**

![Before the fix: the mic status touches the word](screens/issue-105-1-before-difficulty-6.png)

**After the fix, difficulty 6: the status has its own row under the word.**

![After the fix: the mic status is under the word](screens/issue-105-2-after-difficulty-6.png)

**Before the fix, difficulty 7: the word breaks on three lines anywhere, and the status is pressed against it.**

![Before the fix: a long word on three lines](screens/issue-105-3-before-difficulty-7.png)

**After the fix, difficulty 7: the word is split once, in the middle, with a hyphen.**

![After the fix: a long word on two lines](screens/issue-105-4-after-difficulty-7.png)

### Fix

| Change | File |
| --- | --- |
| `getReadingWordLayout(word)` gives the font size and the lines of a word: one line at the largest size that fits (40 px at most); when that would be under 20 px, two lines split in the middle with a hyphen. Sizes come from measures in the game (text area 224 px wide, one character 0.45 em) | `src/utils/readingWordLayout.js` |
| The reading game uses that layout, and the mic status is a normal row under the word instead of being laid over the box | `src/components/skills/games/ReadingGame.jsx` |

### Tests

| Test | What it protects |
| --- | --- |
| `readingWordLayout.test.js` | Every reading word of the game (difficulties 1 to 7) fits the box width, on at most two lines, between 16 and 40 px; a very long word is split once in the middle with a hyphen |
| `components/MiniGames.test.jsx` | The game shows a long word on two lines at the computed size; the mic status is not laid over the box |

### Limits

- The hyphen is placed in the middle of the word, not between syllables.
- The sizes rely on the pixel font of the game. A theme with another, wider font would need new measures.

---

## DEBT-014: `perfectMemoryGames` never incremented

### Problem

The achievement "Perfectionist" (`src/constants/achievements.js`) says "Complete a memory game without any mismatches". It unlocks when `stats.perfectMemoryGames` is at least 1.

Nothing in the game ever raised that counter. Before the fix, the name appeared in two places only: the achievement that reads it, and the default value `0` in `src/utils/achievementUtils.js`. The memory game (`MemoryGame.jsx`) did not even count the mismatches of a game, and it reported a win with a bare `'WIN'`, so the battle code could not know whether the game was perfect.

Consequence: "Perfectionist" was impossible to unlock, for every player, however well they played.

### Reproduction

A perfect memory game is played in the game (all pairs found, no mismatch), then the menu is opened on the achievements. Production build of `main` before the fix, headless Chromium, new save, "Blocks" theme.

| | Before the fix | After the fix |
| --- | --- | --- |
| `stats.perfectMemoryGames` after the game | 0 | 1 |
| Achievements unlocked | 3 of 20 | 4 of 20 |

**Before the fix: the game was perfect, the counter stays at 0 and the Perfectionist icon (circle with a check mark) stays locked.**

![Achievements after a perfect memory game, before the fix: 3 of 20](screens/debt-014-1-before-perfect-game-not-counted.png)

**After the fix: the same game unlocks the Perfectionist achievement (4 of 20, the check mark icon is lit).**

![Achievements after a perfect memory game, after the fix: 4 of 20](screens/debt-014-2-after-perfect-game-counted.png)

### Fix

| Change | File |
| --- | --- |
| The memory game counts its mismatches (reset at the start of each game) and reports `onMathSubmit('WIN', { perfect })`, with `perfect` true when there was none | `src/components/skills/games/MemoryGame.jsx` |
| The result is passed on to the battle logic | `src/App.jsx` |
| When a memory game is won with `perfect: true`, `perfectMemoryGames` goes up by one. Other skills, and a win with no result, never change it | `src/hooks/useBattle.js` (`handleSuccessHit`) |

### Tests

| Test file | What it protects |
| --- | --- |
| `components/MemoryGame.test.jsx` | A game without a mismatch reports `perfect: true`; one mismatch makes it `perfect: false`; nothing is reported before every pair is found |
| `hooks/useBattle.perfectMemory.test.js` | The counter starts at 0, goes up on a perfect memory win, adds up over several games, ignores an imperfect win, a win with no result and other skills; "Perfectionist" unlocks |

The two test files failed before the fix (5 tests) and pass after.

### Limits

- The counter is raised when the game is won, so a game that is abandoned or lost is not counted, which is the intended rule.
- Players who already won perfect games before this fix are not credited: the game never recorded them, so there is nothing to recover.
- The screenshots use a headless browser that plays the game by itself, on a new save.

---

## Issue #103: switching profile mixes two profiles

### Problem

The game has three profiles, each with its own save. `handleSwitchProfile` (`src/hooks/useGameState.js`) reloaded the skills and the theme of the new profile, but not three other values: the stats (defeat counters, used by the achievements), the selected border and its color.

These values stayed those of the previous profile. The save effects then wrote them under the new profile, so its real save was overwritten.

### Steps to reproduce

Switching the border:

1. Open the game in a browser and open the Console (F12). Paste, then press Enter (this sets a border on profile 1 and the default one on profile 3, and reloads the page):
   ```js
   localStorage.setItem('borderEffect_p1','lifestream'); localStorage.setItem('borderEffect_p3','solid'); location.reload()
   ```
2. Click the gear icon (top left) to open the settings, then click the "Player 3" card.
3. Close the settings and click the sparkles icon (top left) to open "Themes & Cosmetics". Look at "Border effects".

**Expected:** profile 3 shows its own border, "Default" (marked ACTIVE).
**Actual:** "Lifestream" is marked ACTIVE, although the badge it needs is not earned on profile 3 (its tooltip says "Badge Required" and "Locked").

Switching the stats:

1. In the Console, give profile 1 some stats, then reload:
   ```js
   localStorage.setItem('heroSkills_v23_p1', JSON.stringify({skills:{}, stats:{totalMobsDefeated:42}})); location.reload()
   ```
2. Open the settings and click the "Player 3" card.
3. In the Console, read the saved stats of profile 3:
   ```js
   JSON.parse(localStorage.getItem('heroSkills_v23_p3')).stats.totalMobsDefeated
   ```

**Expected:** `0`.
**Actual:** `42` (the stats of profile 1 were saved under profile 3).

Resetting a profile:

1. Set a border on profile 1 as in the first scenario (profile 1 must be the open profile).
2. Open the settings, click "DELETE PROFILE PROGRESS", type `DELETE` and confirm. The page reloads.
3. Open "Themes & Cosmetics".

**Expected:** the border is "Default" again.
**Actual:** the border chosen before the reset is still active.

### Reproduction

Profile 1 has the Emerald badge, the "Lifestream" border and 42 mobs defeated. Profile 3 has no badge, the default border and 0 mobs defeated. In the settings, switch from profile 1 to profile 3. Production build in headless Chromium, with saves built for the test.

| Profile 3 after the switch | Before the fix | After the fix |
| --- | --- | --- |
| Active border | Lifestream (from profile 1, locked on profile 3) | Default (its own) |
| Saved border (`borderEffect_p3`) | `lifestream` | `solid` |
| Saved mobs defeated | 42 | 0 |
| Saved theme changes | 3 | 0 |

**Before the fix: on profile 3, "Lifestream" is marked ACTIVE although it needs the Emerald badge.**

![Before the fix: the border of profile 1 is active on profile 3](screens/issue-103-1-before-border-of-profile-1-on-profile-3.png)

**After the fix: profile 3 keeps its own border, "Default".**

![After the fix: profile 3 keeps its own border](screens/issue-103-2-after-profile-3-keeps-its-border.png)

### Fix

| Change | File |
| --- | --- |
| `handleSwitchProfile` also reloads the stats, the border and the border color of the new profile | `src/hooks/useGameState.js` |
| The border and its color are read by two small helpers (`loadBorder`, `loadBorderColor`), used at startup and when switching | `src/hooks/useGameState.js` |
| Resetting a profile ("Delete profile progress") also removes its border and border color. They are saved apart from the skills, so a reset profile kept a border it had not earned | `src/hooks/useGameState.js` (`handleReset`) |

### Tests

| Test (`hooks/useGameState.saves.test.js`) | What it protects |
| --- | --- |
| Shows the data of the new profile | Stats, border and color come from the new profile |
| Does not overwrite the new profile's save | Its saved stats, border and color are unchanged |
| Switching back | Profile 1 still has its own data |
| Profile with no save | Default stats, border and color |
| Reset | The border and color of the reset profile are removed, those of the other profiles are kept |

Four of these tests failed before the fix (three for the switch, one for the reset) and pass after. The reset was checked by this test only: the browser check could not run on the overloaded test machine.

### Limits

- Saves already mixed by this bug are not repaired: the game cannot know which values were the real ones.
- The login of the day is recorded once, for the profile open at startup. Switching profile does not record it for the new profile (it did not before either, the old profile's dates were copied).

---

## Open work

No bug of this report is still open. The two bugs that were listed here, [#37](https://github.com/0x11semprez/codewash/issues/37) and [#54](https://github.com/0x11semprez/codewash/issues/54), are fixed (PR [#82](https://github.com/0x11semprez/codewash/pull/82) and [#81](https://github.com/0x11semprez/codewash/pull/81)).

One problem is known but not reproduced: a mob picture sometimes shows the broken-image placeholder (a box with a package icon and the creature name). It was seen on a real machine, not in the tests, and it is not tracked in an issue yet.

---

## Issue #104: bottom of the screen cut on short windows

### Problem

The skill cards have a fixed design size (300 x 600 px). On the main screen the centre card is drawn 1.1 times bigger, and during a battle it is zoomed 1.5 times (900 px high), whatever the window height. The page also grew with its content (`min-h-screen`), so the buttons placed at the bottom of the page (bug report, language, hearts) were pushed below the window.

#97 already made the logo, the title and the carousel area follow the window height, but not the cards, so they still overflowed.

### Steps to reproduce

1. Open the game in a browser window whose page height is under about 1090 px. For example a 1366 x 768 window, or a 1080p screen with the browser tabs and bars (or the F12 panel docked at the bottom).
2. Look at the main screen: the action button of the centre card ("ENCHANT!"), the hearts at the bottom, the language button (bottom left) and the bug report button (bottom right).
3. Click the action button of the centre card to start a battle and look at the big battle card.

**Expected:** every button is visible without scrolling, and the battle card fits the window.
**Actual:** measured in the production build:

| Window | Page height | Centre card button | Battle card |
| --- | --- | --- | --- |
| 1920 x 1080 | 1120 px | visible | fits |
| 1536 x 730 | 812 px | cut (bottom at 790) | top at -85 px, cut |
| 1366 x 768 | 846 px | cut (bottom at 812) | top at -66 px, cut |
| 1280 x 720 | 804 px | cut (bottom at 785) | top at -90 px, cut |

On the 1366 x 768 window the card also covers the title, and the bug report and language buttons are below the window.

### Reproduction

Production build in headless Chromium, new save, "Blocks" theme. "Cut" means a part is outside the window.

| Window | Before: page height | Before: centre card button | Before: battle card | After |
| --- | --- | --- | --- | --- |
| 1920 x 1080 | 1120 px (bug button at 1096) | visible | fits | everything fits |
| 1920 x 940 | 997 px | visible | fits | everything fits |
| 1536 x 730 | 812 px | cut (bottom at 790) | cut at the top (-85) | everything fits |
| 1366 x 768 | 846 px | cut (bottom at 812) | cut at the top (-66) | everything fits |
| 1280 x 720 | 804 px | cut (bottom at 785) | cut at the top (-90) | everything fits |

After the fix the page is exactly the window height in every case, and the bug report button, the language button, the centre card and the battle card are fully visible.

**Before the fix (1366 x 768): the card covers the title, its button is cut, and the bug report and language buttons are below the window.**

![Before the fix: the bottom of the main screen is cut](screens/issue-104-1-before-main-screen-cut.png)

**After the fix (1366 x 768): the cards shrink to fit, every button is visible.**

![After the fix: the main screen fits the window](screens/issue-104-2-after-main-screen-fits.png)

**Before the fix (1366 x 768): the battle card goes out of the window at the top and at the bottom.**

![Before the fix: the battle card is cut](screens/issue-104-3-before-battle-card-cut.png)

**After the fix (1366 x 768): the battle card fits the window.**

![After the fix: the battle card fits](screens/issue-104-4-after-battle-card-fits.png)

### Fix

| Change | File |
| --- | --- |
| New hook `useViewportScale`: a card scale (the centre card uses 56% of the window height, never more than its design size) and a battle scale (the 1.5 zoom, reduced so the card fits with a 20 px margin), updated on resize | `src/hooks/useViewportScale.js` |
| The carousel height, the card positions and the card sizes use the card scale | `src/App.jsx` |
| The page is exactly the window height (`h-screen`), so the bottom buttons stay on screen | `src/App.jsx` |
| The title size also follows the window height (`min(10vw, 12vh)`) | `src/App.jsx` |
| The battle card and its info panel use the battle scale | `src/components/skills/SkillCard.jsx` |

### Tests

| Test (`hooks/useViewportScale.test.js`) | What it protects |
| --- | --- |
| Card scale | Full size on a tall window, smaller on shorter ones, never below 0.5 |
| Battle scale | 1.5 zoom when it fits, otherwise the card fits the window height |
| Hook | Gives the scales of the window and follows a resize |

The existing carousel and battle tests pass unchanged.

### Limits

- The cards are scaled as a whole, so on very short windows (below about 700 px) the text inside them gets small. The scale never goes below 0.5.
- Checked in headless Chromium at five window sizes, not on a real phone or in the Electron window.
