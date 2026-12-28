import type {SquadChallenge, SquadMember, SquadMetric} from '../types';

function toUrlSafeBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromUrlSafeBase64(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

interface InvitePayloadV1 {
  v: 1;
  id: string;
  t: string; // title
  e: string; // emoji
  m: SquadMetric; // metric
  g: number; // goal target
  d: number; // durationDays
  s: string; // startDate ISO
  c: string; // creator name
  ce: string; // creator emoji
  cp: number; // creator progress
  cs: number; // creator streak
}

export interface ProgressPayloadV1 {
  v: 1;
  cid: string; // challengeId
  mid: string; // memberId (stable per user/device)
  n: string; // display name
  e: string; // emoji avatar
  p: number; // progress value
  st: number; // streak days
  at: string; // updatedAt ISO
}

export function encodeSquadInvite(challenge: SquadChallenge, self?: SquadMember): string {
  const payload: InvitePayloadV1 = {
    v: 1,
    id: challenge.id,
    t: challenge.title.slice(0, 80),
    e: challenge.emoji || '🏆',
    m: challenge.metric,
    g: challenge.target,
    d: challenge.durationDays,
    s: challenge.startDate,
    c: (self?.name || 'Friend').slice(0, 40),
    ce: self?.emoji || '🌟',
    cp: Number((self?.progress ?? 0).toFixed(2)),
    cs: Math.max(0, Math.round(self?.streak ?? 0)),
  };
  return `SQD-${toUrlSafeBase64(JSON.stringify(payload))}`;
}

export function buildSquadInviteLink(challenge: SquadChallenge, self?: SquadMember): string {
  const code = encodeSquadInvite(challenge, self);
  if (typeof window === 'undefined') return code;
  const url = new URL(window.location.href);
  url.searchParams.set('squad', code);
  url.hash = '';
  return url.toString();
}

export function decodeSquadInvite(rawInput: string): SquadChallenge | null {
  try {
    let trimmed = rawInput.trim();
    if (!trimmed) return null;

    if (trimmed.includes('squad=')) {
      try {
        const parsedUrl = new URL(trimmed);
        const param = parsedUrl.searchParams.get('squad');
        if (param) trimmed = param.trim();
      } catch {
        const match = trimmed.match(/squad=([A-Za-z0-9\-_]+)/);
        if (match?.[1]) trimmed = match[1];
      }
    }

    const body = trimmed.startsWith('SQD-') ? trimmed.slice(4) : trimmed;
    const data = JSON.parse(fromUrlSafeBase64(body)) as Partial<InvitePayloadV1>;
    if (!data || data.v !== 1 || !data.id || !data.t || !data.m) return null;

    const validMetrics: SquadMetric[] = ['study_hours', 'water_cups', 'sparks', 'days_active'];
    const metric: SquadMetric = validMetrics.includes(data.m) ? data.m : 'study_hours';
    const creatorMember: SquadMember = {
      id: `host-${data.id}`,
      name: String(data.c || 'Friend').slice(0, 40),
      emoji: String(data.ce || '🌟').slice(0, 4),
      progress: Number.isFinite(Number(data.cp)) ? Math.max(0, Number(data.cp)) : 0,
      streak: Number.isFinite(Number(data.cs)) ? Math.max(0, Math.round(Number(data.cs))) : 0,
      cheers: 0,
      updatedAt: new Date().toISOString(),
      isSelf: false,
    };

    return {
      id: String(data.id),
      title: String(data.t).slice(0, 80),
      emoji: String(data.e || '🏆').slice(0, 4),
      metric,
      target: Math.max(1, Number(data.g) || 7),
      durationDays: Math.max(1, Math.min(365, Math.round(Number(data.d) || 7))),
      startDate: String(data.s || new Date().toISOString().slice(0, 10)),
      createdAt: new Date().toISOString(),
      members: [creatorMember],
    };
  } catch {
    return null;
  }
}

export function encodeProgressCode(challengeId: string, self: SquadMember): string {
  const payload: ProgressPayloadV1 = {
    v: 1,
    cid: challengeId,
    mid: self.id,
    n: self.name.slice(0, 40),
    e: self.emoji || '🌟',
    p: Number(Math.max(0, self.progress).toFixed(2)),
    st: Math.max(0, Math.round(self.streak)),
    at: new Date().toISOString(),
  };
  return `PRG-${toUrlSafeBase64(JSON.stringify(payload))}`;
}

export function decodeProgressCode(rawInput: string): {challengeId: string; member: SquadMember} | null {
  try {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;
    const body = trimmed.startsWith('PRG-') ? trimmed.slice(4) : trimmed;
    const data = JSON.parse(fromUrlSafeBase64(body)) as Partial<ProgressPayloadV1>;
    if (!data || data.v !== 1 || !data.cid || !data.n) return null;

    return {
      challengeId: String(data.cid),
      member: {
        id: String(data.mid || `fr-${data.n.toLowerCase().replace(/\s+/g, '-')}`),
        name: String(data.n).slice(0, 40),
        emoji: String(data.e || '🌟').slice(0, 4),
        progress: Number.isFinite(Number(data.p)) ? Math.max(0, Number(data.p)) : 0,
        streak: Number.isFinite(Number(data.st)) ? Math.max(0, Math.round(Number(data.st))) : 0,
        cheers: 0,
        updatedAt: typeof data.at === 'string' ? data.at : new Date().toISOString(),
        isSelf: false,
      },
    };
  } catch {
    return null;
  }
}

export function buildProgressShareText(
  challenge: SquadChallenge,
  self: SquadMember,
  metricLabel: string,
  isAr: boolean
): string {
  const code = encodeProgressCode(challenge.id, self);
  if (isAr) {
    return `${challenge.emoji} تقدمي اليوم في «${challenge.title}»\n${self.emoji} ${self.name}: ${self.progress} ${metricLabel} · 🔥 ${self.streak}\n\nكود التحديث (الصقه في تحديات الأصدقاء):\n${code}`;
  }
  return `${challenge.emoji} My progress in "${challenge.title}"\n${self.emoji} ${self.name}: ${self.progress} ${metricLabel} · 🔥 ${self.streak}\n\nSync Code (paste in Squad Hub):\n${code}`;
}
