// GrantFileProtocolExtraPrivileges must stay true: our own pages load via file://. Turning it off gave a blank window (tested).
const { flipFuses, FuseVersion, FuseV1Options } = require('@electron/fuses');
module.exports = async function (ctxOrPath) {
  const p = typeof ctxOrPath === 'string' ? ctxOrPath : require('path').join(ctxOrPath.appOutDir, ctxOrPath.packager.platform.name === 'windows' ? ctxOrPath.packager.appInfo.productFilename + '.exe' : ctxOrPath.packager.executableName);
  await flipFuses(p, { version: FuseVersion.V1,
    [FuseV1Options.RunAsNode]: false,
    [FuseV1Options.EnableCookieEncryption]: true,
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
    [FuseV1Options.EnableNodeCliInspectArguments]: false,
    [FuseV1Options.OnlyLoadAppFromAsar]: false,
    [FuseV1Options.GrantFileProtocolExtraPrivileges]: true });
  console.log('fuses flipped', p);
};
if (require.main === module) module.exports(process.argv[2]);
