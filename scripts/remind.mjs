// 예약 알림 보내기 (GitHub Actions가 15분마다 실행)
// 1) 매일 알림: 각자 정한 시각이 지났는데 오늘 아직 안 했으면(휴식 쿠폰도 없으면) 홈 화면에 설치한 폰으로 푸시. 하루 한 번 (pNLastPush)
// 2) 주간 요약: 일요일 21시 이후 첫 실행에서 한 주에 켠 별을 알려 줌. 주에 한 번 (pNLastWeekly), 설정에서 끈 사람(pNWeekly=false)은 빼기
// 하루는 새벽 4시에 바뀜 (앱과 같은 기준)

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
require('../sky.js');
const SKY = globalThis.SKY;

const ROOM = process.env.ROOM || 'squat-1a36ff9ae15f09ed';
const TZ = process.env.TZ_NAME || 'Asia/Seoul';
const SHIFT = 4 * 60;   // 분

// 지금 한국 시각 → { ymd: 하루 기준(새벽 4시에 바뀜) 날짜, hm: 실제 시각, dow: 하루 기준 요일(0=일) }
export function nowIn(tz, date = new Date()) {
  const f = d => Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23'
  }).formatToParts(d).map(x => [x.type, x.value]));
  const p = f(date), q = f(new Date(date.getTime() - SHIFT * 6e4));
  return { ymd: `${q.year}-${q.month}-${q.day}`, hm: `${p.hour}:${p.minute}`, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(q.weekday) };
}
const dayIndex = (start, ymd) => {
  const a = Date.UTC(...start.split('-').map((v, i) => +v - (i === 1 ? 1 : 0)));
  const b = Date.UTC(...ymd.split('-').map((v, i) => +v - (i === 1 ? 1 : 0)));
  return Math.round((b - a) / 864e5) + 1;
};
// 'HH:MM' → 하루 기준(4시 시작) 안에서 몇 분째인지
const mins = t => { const [h, m] = String(t).split(':').map(Number); return (h * 60 + m - SHIFT + 1440) % 1440; };

// 누구에게 무엇을 보낼지 정하기 (Firebase 없이 테스트할 수 있게 분리)
export function plan(doc, now) {
  const out = [];
  if (!doc || !doc.startDate) return out;
  const day = dayIndex(doc.startDate, now.ymd);
  if (day < 1) return out;
  const goal = doc.goal || 100;
  const set = k => new Set((doc[k] || []).map(Number));
  const d1 = set('p1Data'), d2 = set('p2Data');
  const lit = SKY.litDays(d1, d2), L = Math.min(SKY.TOTAL, lit.length);
  const cur = L < SKY.TOTAL ? SKY.locate(L) : null;   // 다음에 켤 별
  for (const n of [1, 2]) {
    const o = n === 1 ? 2 : 1;
    const tokens = doc[`p${n}Push`] || [];
    if (!tokens.length) continue;                          // 이 사람은 알림을 안 켰음
    const me = doc[`p${n}`] || {}, other = doc[`p${o}`] || {};
    const has = k => (k === 1 ? d1 : d2).has(day);
    const rest = (doc[`p${n}Pass`] || []).includes(day);

    // 1) 매일 알림
    const remind = doc[`p${n}Remind`] ?? '21:00';
    if (remind && mins(now.hm) >= mins(remind) && doc[`p${n}LastPush`] !== now.ymd && !has(n) && !rest) {
      const body = has(o)
        ? `${other.name || '상대'}님은 벌써 했어요. 이제 ${me.name ? me.name + '님' : '당신'}만 하면 오늘의 별이 켜져요`
        : `오늘 ${goal}개, 같이 ${cur ? SKY.SIGNS[cur.sign].name + '의 별을' : '별을'} 켜러 가요`;
      out.push({ n, kind: 'remind', tokens, title: '오늘의 별이 기다리고 있어요', body, day });
    }

    // 2) 주간 요약 (일요일 밤)
    if (now.dow === 0 && mins(now.hm) >= mins('21:00') && doc[`p${n}Weekly`] !== false && doc[`p${n}LastWeekly`] !== now.ymd) {
      const week = lit.filter(d => d > day - 7 && d <= day).length;
      const left = cur ? SKY.SIGNS[cur.sign].stars.length - cur.star : 0;
      const body = week
        ? `이번 주 별 ${week}개를 켰어요 · ${cur ? `${SKY.SIGNS[cur.sign].name} 완성까지 ${left}개` : '12궁을 모두 밝혔어요'}`
        : '이번 주는 별을 켜지 못했어요. 다음 주엔 같이 켜 봐요';
      out.push({ n, kind: 'weekly', tokens, title: '이번 주 우리 하늘', body, day });
    }
  }
  return out;
}

async function main() {
  const { default: admin } = await import('firebase-admin');
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
  if (!sa.project_id) throw new Error('FIREBASE_SERVICE_ACCOUNT 시크릿이 비어 있어요');
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const ref = admin.firestore().collection('squat_rooms').doc(ROOM);
  const snap = await ref.get();
  const now = nowIn(TZ);
  const jobs = plan(snap.data(), now);
  console.log(`${now.ymd} ${now.hm} (${TZ}) 보낼 알림 ${jobs.length}건`);

  for (const j of jobs) {
    const bad = [];
    let sent = 0;
    for (const token of j.tokens) {
      try {
        await admin.messaging().send({
          token,
          data: { title: j.title, body: j.body, tag: `${j.kind}-${now.ymd}` },
          webpush: { headers: { Urgency: 'high', TTL: '7200' } },
          apns: { headers: { 'apns-priority': '10' } }
        });
        sent++;
      } catch (e) {
        console.log(`  도전자 ${j.n}: 보내기 실패 (${e.code || e.message})`);
        if (['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(e.code)) bad.push(token);
      }
    }
    // 한 대에도 못 보냈으면 '오늘 보냄'으로 적지 않음 → 다음 실행 때 다시 시도
    const upd = sent ? { [`p${j.n}${j.kind === 'weekly' ? 'LastWeekly' : 'LastPush'}`]: now.ymd } : {};
    if (bad.length) upd[`p${j.n}Push`] = admin.firestore.FieldValue.arrayRemove(...bad);   // 앱을 지운 폰 정리
    if (Object.keys(upd).length) await ref.set(upd, { merge: true });
    console.log(`  도전자 ${j.n} (${j.kind}): ${sent}대에 보냄, 정리한 토큰 ${bad.length}개`);
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  main().catch(e => { console.error(e); process.exit(1); });
}
