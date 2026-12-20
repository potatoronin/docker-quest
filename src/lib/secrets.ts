import type { MaskedEnvVar } from '../types.js';

const SENSITIVE_KEY_RE = /(pass|passwd|password|secret|token|key|jwt|auth|credential|cookie|private|dsn|connection_string)/i;

export function maskEnvVars(envList: string[]): MaskedEnvVar[] {
  return envList.map((entry) => {
    const eq = entry.indexOf('=');
    const key = eq >= 0 ? entry.slice(0, eq) : entry;
    const rawVal = eq >= 0 ? entry.slice(eq + 1) : '';
    const isSensitive = SENSITIVE_KEY_RE.test(key);
    return {
      key,
      value: isSensitive && rawVal.length > 0 ? '••••••••' : rawVal,
      masked: isSensitive && rawVal.length > 0,
    };
  });
}
