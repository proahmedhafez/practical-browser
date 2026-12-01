# Packaging
Verified on Linux only (this box):
- `npx electron-builder --linux dir -c.electronDist=node_modules/electron/dist -c.electronVersion=45.5.0` builds dist/linux-unpacked, fuses.js runs as afterPack, the packaged app starts and shows the UI (screenshot N-packaged-linux.png). Dev-only test env vars are ignored in the packaged app.
- Found by test: the fuse GrantFileProtocolExtraPrivileges must stay ON (our pages load via file://), otherwise the window is blank.
NOT verified (no Windows/Fedora here): NSIS installer, rpm, AppImage, code signing, auto-update.
1. Windows: build on a Windows machine: `npm i`, `npx electron-builder --win` (nsis target in package.json).
2. Fedora: `npx electron-builder --linux rpm` needs rpmbuild. chrome-sandbox must be root-owned mode 4755, or run with user namespaces enabled.
3. Auto-update: needs electron-updater + a host serving latest.yml. Replace the publish URL in package.json (placeholder now). Unsigned Windows builds show SmartScreen warnings.
4. Passwords use safeStorage (DPAPI on Windows): unverified there.
