import { setZXingModuleOverrides } from "barcode-detector";

/** Browsers without a built-in QR reader (iPhone) load one. Serve it with the app instead of from another company's server. */
const base = process.env.EXPO_BASE_URL ?? "";
setZXingModuleOverrides({ locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? `${base}/zxing_reader.wasm` : prefix + path) });
