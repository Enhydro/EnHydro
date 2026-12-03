// src/discovery/address-rules.ts
function isLinkLocal(address) {
  return address.startsWith("169.254.") || address.toLowerCase().startsWith("fe80:");
}
function isUnspecified(address) {
  return address === "0.0.0.0" || address === "::";
}
function isNumericAddress(address) {
  return /^[0-9.]+$/.test(address) || address.includes(":");
}
function isIpv4(address) {
  return address.includes(".") && !address.includes(":");
}
function isVirtualInterface(name) {
  return name.startsWith("utun") || name.startsWith("tun") || name.startsWith("tap") || name.startsWith("bridge") || name.startsWith("awdl") || name.startsWith("llw") || name.startsWith("ap") || name.startsWith("vmnet") || name.startsWith("docker");
}

// src/discovery/connectable-host.ts
function connectableHost(svc, allowHostname = false) {
  const numeric = (svc.addresses ?? []).filter(
    (address) => isNumericAddress(address) && !isUnspecified(address)
  );
  const routable = numeric.filter((address) => !isLinkLocal(address));
  return routable.find(isIpv4) ?? routable[0] ?? // Only link-local left. Still worth a try - it is what an ad-hoc/AirDrop-style link looks like -
  // but only after every routable option has been ruled out.
  numeric.find(isIpv4) ?? numeric[0] ?? (svc.host && allowHostname ? svc.host : void 0);
}

// src/discovery/advertisable-address.ts
function advertisableAddress(candidates) {
  return candidates.find(
    (candidate) => !candidate.internal && !(candidate.interfaceName && isVirtualInterface(candidate.interfaceName)) && isNumericAddress(candidate.address) && isIpv4(candidate.address) && !isUnspecified(candidate.address) && !isLinkLocal(candidate.address)
  )?.address;
}

// src/discovery/local-address-watch.ts
var DEFAULT_LOCAL_ADDRESS_POLL_MS = 5e3;
function watchLocalAddress(options) {
  const intervalMs = options.intervalMs ?? DEFAULT_LOCAL_ADDRESS_POLL_MS;
  const start = options.setInterval ?? ((handler, ms) => setInterval(handler, ms));
  const stop = options.clearInterval ?? ((handle2) => clearInterval(handle2));
  let previous = options.read();
  const handle = start(() => {
    const next = options.read();
    if (next === previous) return;
    previous = next;
    options.onChanged(next);
  }, intervalMs);
  return () => stop(handle);
}

// src/discovery/index.ts
var MDNS_BARE_SERVICE_TYPE = "offgrid";
var MDNS_SERVICE_TYPE = `_${MDNS_BARE_SERVICE_TYPE}._tcp`;
var MDNS_SERVICE_NAME = "Off Grid";
var MDNS_DOMAIN = "local";
var TXT_DEVICE_ID = "id";
var TXT_DEVICE_NAME = "name";
var TXT_PLATFORM = "platform";
var TXT_VERSION = "version";
var TXT_CAPABILITIES = "caps";
var TXT_ADDRESS = "addr";
function createTxtRecord(device) {
  return {
    [TXT_DEVICE_ID]: device.id,
    [TXT_DEVICE_NAME]: device.name,
    [TXT_PLATFORM]: device.platform,
    [TXT_VERSION]: device.version,
    ...device.capabilities?.modelTransfer ? { [TXT_CAPABILITIES]: "model-transfer" } : {},
    // Only a real address is worth publishing. A wildcard bind (0.0.0.0) or a name says nothing a
    // peer can dial, so it is left out rather than advertised as though it were an address.
    ...isDialableAddress(device.host) ? { [TXT_ADDRESS]: device.host } : {}
  };
}
function isDialableAddress(host) {
  if (!host) return false;
  if (host === "0.0.0.0" || host === "::" || host === "127.0.0.1") return false;
  return /^[0-9.]+$/.test(host) || host.includes(":");
}
function sightingTxt(txt, previousTxt) {
  const current = txt ?? {};
  if (!previousTxt || current[TXT_DEVICE_ID]) return current;
  return {
    [TXT_DEVICE_ID]: previousTxt[TXT_DEVICE_ID] ?? "",
    [TXT_DEVICE_NAME]: previousTxt[TXT_DEVICE_NAME] ?? "",
    [TXT_PLATFORM]: previousTxt[TXT_PLATFORM] ?? "",
    [TXT_VERSION]: previousTxt[TXT_VERSION] ?? "",
    ...previousTxt[TXT_CAPABILITIES] ? { [TXT_CAPABILITIES]: previousTxt[TXT_CAPABILITIES] } : {},
    ...current
  };
}
function parseTxtRecord(txt, host, port) {
  const id = txt[TXT_DEVICE_ID];
  const name = txt[TXT_DEVICE_NAME];
  const platform = txt[TXT_PLATFORM];
  const version = txt[TXT_VERSION];
  const capabilities = new Set((txt[TXT_CAPABILITIES] ?? "").split(","));
  if (!id || !name || !platform || !version) {
    return null;
  }
  const advertised = txt[TXT_ADDRESS];
  const resolved = isDialableAddress(advertised) ? advertised : isDialableAddress(host) ? host : host;
  return {
    id,
    name,
    platform,
    version,
    host: resolved,
    port,
    ...capabilities.has("model-transfer") ? { capabilities: { modelTransfer: true } } : {}
  };
}
function createDiscoveredDevice(device) {
  return {
    ...device,
    lastSeen: Date.now()
  };
}
function isDeviceStale(device, maxAgeMs = 3e4) {
  return Date.now() - device.lastSeen > maxAgeMs;
}
function filterStaleDevices(devices, maxAgeMs = 3e4) {
  return devices.filter((device) => !isDeviceStale(device, maxAgeMs));
}
function updateDeviceList(devices, newDevice) {
  const existingIndex = devices.findIndex((d) => d.id === newDevice.id);
  if (existingIndex >= 0) {
    const updated = [...devices];
    updated[existingIndex] = { ...newDevice, lastSeen: Date.now() };
    return updated;
  }
  return [...devices, newDevice];
}
function removeDevice(devices, deviceId) {
  return devices.filter((d) => d.id !== deviceId);
}

export {
  isVirtualInterface,
  connectableHost,
  advertisableAddress,
  DEFAULT_LOCAL_ADDRESS_POLL_MS,
  watchLocalAddress,
  MDNS_BARE_SERVICE_TYPE,
  MDNS_SERVICE_TYPE,
  MDNS_SERVICE_NAME,
  MDNS_DOMAIN,
  TXT_DEVICE_ID,
  TXT_DEVICE_NAME,
  TXT_PLATFORM,
  TXT_VERSION,
  TXT_CAPABILITIES,
  TXT_ADDRESS,
  createTxtRecord,
  isDialableAddress,
  sightingTxt,
  parseTxtRecord,
  createDiscoveredDevice,
  isDeviceStale,
  filterStaleDevices,
  updateDeviceList,
  removeDevice
};
//# sourceMappingURL=chunk-KJ7SD3CG.mjs.map