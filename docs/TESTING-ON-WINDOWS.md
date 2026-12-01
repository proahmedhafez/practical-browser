# Testing on your Windows laptop

Nothing here has been run on Windows yet. Everything so far was tested on Linux. This list is how you find out what differs.

## Install
1. Get the installer (PracticalBrowser-<version>-win-x64.exe) from whoever built it. It is not code-signed, so Windows SmartScreen will say "unknown publisher". Click More info, then Run anyway.
2. Choose "just for me" (no admin needed). Pick the folder or keep the default. Finish.
3. A Desktop and Start Menu shortcut named "Practical Browser" should appear.

## First run
- It opens one window with the top bar and a bottom dock, and a new-tab page with a clock.
- Default search is Google. Look is the default blue/purple one. Language follows what you set in Settings (Arabic or English).
- Second launch while it is open should focus the same window, not open a second copy.
- If a taskbar icon shows the diamond-in-a-ring logo, the icon is fine.

## 10 things to click (note PASS / FAIL / what you saw)
1. Type a site in the top bar, press Enter. Does it load? Then try a search word instead.
2. Open 3 tabs from the dock, switch between them, close one.
3. Press Ctrl+T, Ctrl+W, Ctrl+L, Ctrl+Tab. Do they work?
4. Save a bookmark with the folder-star button. Find it in the dock folder at the far left.
5. Settings > Look: switch Day / Night / Follow system. Change the accent colour. Pick a wallpaper image, open a new tab, then Reset to default.
6. Settings > Language: switch to Arabic. Text should flip right-to-left; the dock stays left-to-right.
7. Download a small file. Open it from the Downloads page, and use "show in folder" (Explorer should open with it selected).
8. Passwords page: add a password by hand or CSV import. Close and reopen the browser. Is it still there? (This tests Windows encryption.)
9. Open a site that asks for notifications. Allow it. Then Settings > Saved site permissions: is it listed? Change it to Block, then remove it with the x.
10. Settings > Clear browsing data: clear history and cookies. Check History is empty. Also try Import from Chrome or Edge if you have it installed.

## Also watch for
- Blurry text or slow animation (say your laptop model if so).
- Anything that looks cut off at 125% or 150% Windows display scaling.
- Uninstall from Settings > Apps. Your data in %APPDATA% stays unless you delete it.

Send back: the list with PASS/FAIL, plus a screenshot for any FAIL.
