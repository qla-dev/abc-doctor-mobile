// Increment this revision when native code changes without an app version bump.
const revision = 1;

module.exports = function otaConfig(version, channel = 'production') {
  if (channel === 'off') return { updates: { enabled: false } };
  if (!['staging', 'production'].includes(channel)) throw new Error('Unknown ABC_OTA_CHANNEL');
  return {
    runtimeVersion: `abc-doctors-${version}-selfhost-${channel}.${revision}`,
    updates: {
      enabled: true,
      url: 'https://app.abc-doctors.com/api/ota/manifest',
      requestHeaders: { 'x-abc-doctors-ota-channel': channel },
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
      codeSigningCertificate: './ota-certificate.pem',
      codeSigningMetadata: { keyid: 'root', alg: 'rsa-v1_5-sha256' },
    },
  };
};
