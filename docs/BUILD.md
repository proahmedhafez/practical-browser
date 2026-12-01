# Practical Browser (Electron 45.5.0 shell)
Own-UI browser: top bar, floating bottom dock, bookmarks folder in the dock, split view, side panel, Arabic/English (RTL), IBM Plex Sans Arabic.

## Run (dev)
    npm install        # needs Node 20+, downloads Electron 45.5.0
    npx electron .
Dev-only test hooks (env vars like PW_FAKE, SHOT_DIR) only work when the app is NOT packaged.

## Build
    npx electron-builder --linux dir        # unpacked Linux build (tested)
    npx electron-builder --win nsis         # Windows installer config (NEVER built or run yet; build on Windows or with wine)
fuses.js runs after pack. The fuse GrantFileProtocolExtraPrivileges must stay ON or the window is blank.
Auto-update: no code yet; package.json publish URL is a placeholder.
No keys, certificates or secrets are in this folder. Installer is unsigned.
