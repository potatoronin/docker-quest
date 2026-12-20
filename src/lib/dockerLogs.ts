import type { LogLevel, LogLine } from '../types.js';

const ANSI_RE = /\x1B\[[0-9;]*[A-Za-z]/g;
const TS_PREFIX_RE = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)\s+(.*)$/;
const ERR_RE = /\b(error|err|fatal|panic|exception|unhandled|econnrefused|enoent|sigkill|oom)\b|\s5\d{2}\b/i;
const WARN_RE = /\b(warn|warning|deprecated|slow|retry|timeout|backoff)\b|\s4\d{2}\b/i;

export function stripAnsi(text: string): string {
  return text.replace(ANSI_RE, '');
}

export function classifyLogLevel(stream: 'stdout' | 'stderr', text: string): LogLevel {
  if (ERR_RE.test(text)) return 'ERR';
  if (WARN_RE.test(text)) return 'WARN';
  if (stream === 'stderr') return 'WARN';
  return 'INFO';
}

export function parseLogLine(stream: 'stdout' | 'stderr', rawLine: string): LogLine | null {
  const clean = stripAnsi(rawLine).replace(/\r$/, '');
  if (!clean.trim()) return null;

  const match = TS_PREFIX_RE.exec(clean);
  const ts = match ? match[1].slice(11, 19) : new Date().toISOString().slice(11, 19);
  const text = match ? match[2] : clean;
  return {
    ts,
    stream,
    level: classifyLogLevel(stream, text),
    text,
  };
}

/**
 * Checks whether a buffer begins with Docker's 8-byte multiplexed frame header:
 * [streamType (1|2|3), 0, 0, 0, uint32BE size].
 */
function looksMultiplexed(buf: Buffer): boolean {
  if (buf.length < 8) return false;
  const st = buf[0];
  return (st === 1 || st === 2 || st === 3) && buf[1] === 0 && buf[2] === 0 && buf[3] === 0;
}

export function demuxDockerLogs(buf: Buffer): LogLine[] {
  const lines: LogLine[] = [];
  if (buf.length === 0) return lines;

  if (!looksMultiplexed(buf)) {
    for (const line of buf.toString('utf8').split('\n')) {
      const parsed = parseLogLine('stdout', line);
      if (parsed) lines.push(parsed);
    }
    return lines;
  }

  let offset = 0;
  while (offset + 8 <= buf.length) {
    const streamType = buf[offset];
    if ((streamType !== 1 && streamType !== 2 && streamType !== 3) || buf[offset + 1] !== 0 || buf[offset + 2] !== 0 || buf[offset + 3] !== 0) {
      // Fallback for trailing raw text
      const rest = buf.subarray(offset).toString('utf8');
      for (const line of rest.split('\n')) {
        const parsed = parseLogLine('stdout', line);
        if (parsed) lines.push(parsed);
      }
      break;
    }
    const frameSize = buf.readUInt32BE(offset + 4);
    offset += 8;
    const end = Math.min(buf.length, offset + frameSize);
    const stream: 'stdout' | 'stderr' = streamType === 2 ? 'stderr' : 'stdout';
    const chunkText = buf.subarray(offset, end).toString('utf8');
    for (const line of chunkText.split('\n')) {
      const parsed = parseLogLine(stream, line);
      if (parsed) lines.push(parsed);
    }
    offset = end;
  }
  return lines;
}

export function createStreamDemuxer(onLine: (line: LogLine) => void): (chunk: Buffer) => void {
  let pending = Buffer.alloc(0);
  let mode: 'unknown' | 'mux' | 'raw' = 'unknown';

  return (chunk: Buffer) => {
    pending = Buffer.concat([pending, chunk]);
    if (mode === 'unknown' && pending.length >= 8) {
      mode = looksMultiplexed(pending) ? 'mux' : 'raw';
    }

    if (mode === 'raw' || (mode === 'unknown' && pending.length < 8)) {
      const text = pending.toString('utf8');
      const idx = text.lastIndexOf('\n');
      if (idx === -1) return;
      const complete = text.slice(0, idx);
      pending = Buffer.from(text.slice(idx + 1), 'utf8');
      for (const line of complete.split('\n')) {
        const parsed = parseLogLine('stdout', line);
        if (parsed) onLine(parsed);
      }
      return;
    }

    while (pending.length >= 8) {
      const st = pending[0];
      if ((st !== 1 && st !== 2 && st !== 3) || pending[1] !== 0 || pending[2] !== 0 || pending[3] !== 0) {
        mode = 'raw';
        break;
      }
      const frameSize = pending.readUInt32BE(4);
      if (pending.length < 8 + frameSize) break;
      const stream: 'stdout' | 'stderr' = st === 2 ? 'stderr' : 'stdout';
      const frame = pending.subarray(8, 8 + frameSize).toString('utf8');
      pending = pending.subarray(8 + frameSize);
      for (const line of frame.split('\n')) {
        const parsed = parseLogLine(stream, line);
        if (parsed) onLine(parsed);
      }
    }
  };
}
