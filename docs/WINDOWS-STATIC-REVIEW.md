# Windows static review (read from code on Linux, not run on Windows)

## Paths
- All file paths use path.join and app.getPath('userData'); no hard-coded slashes.
- Chrome/Edge import reads %LOCALAPPDATA% and %APPDATA% from process.env with empty fallback (main.js importChromium, extra.js history import). Safe if unset; it just finds nothing. Not tested against real Windows profile folders.
- FIXED: download file names are now sanitised for Windows (trailing dots/spaces removed, CON/PRN/AUX/NUL/COM1/LPT1 names prefixed with _). Unit-checked in Node on Linux with 6 names.
- FIXED: the "dangerous file" warning list now also covers .url .pif .cpl .msc .wsh .hta .chm .ps1xml .psm1 .scf .inf and macro Office files.
- ADDED: single-instance lock (second launch focuses the first window) and AppUserModelID so the taskbar groups and the icon show properly.

## Password storage (DPAPI via Electron safeStorage)
- Passwords are stored only if safeStorage.isEncryptionAvailable() is true; otherwise the page shows "noenc" and nothing is written in plain text. On Windows, safeStorage uses DPAPI, which is normally available for a logged-in user.
- Limits to know: DPAPI ties data to the Windows user account. Another app running as the same user can decrypt it, and a Windows password reset or a profile copy to another PC makes saved passwords unreadable. No autofill exists.
- The PW_FAKE bypass only works when the app is not packaged (E() returns undefined when packaged), so the installer build cannot use it.
- Real DPAPI is NOT verified here.

## NSIS / installer config (package.json)
- Target nsis, per-user (perMachine false), oneClick false, folder choice allowed, Desktop and Start Menu shortcuts, user data kept on uninstall. requestedExecutionLevel asInvoker (no admin prompt).
- Icon: build/icon.ico (original, generated) plus icon.png.
- Fuses hook (fuses.js) runs after pack; GrantFileProtocolExtraPrivileges must stay ON or the window is blank (found in Linux packaged test).
- Auto-update URL is still a placeholder (https://REPLACE-WITH-YOUR-UPDATE-HOST/updates). Until it is set, no auto-update code is wired in the app yet, so it will not update itself.
- Not signed: SmartScreen warning expected. The installer was not built on Windows and not run.
