// 예약 알림 보내기 (GitHub Actions가 15분마다 실행)
// 각자 정한 알림 시각이 지났는데 오늘 도장(또는 휴식 쿠폰)이 없으면, 홈 화면에 설치한 폰으로 푸시를 보낸다.
// 하루에 한 사람당 한 번만 보낸다 (p1LastPush / p2LastPush 에 날짜 기록).

const ROOM = process.env.ROOM || 'squat-1a36ff9ae15f09ed';
const TZ = process.env.TZ_NAME || 'Asia/Seoul';
const TOTAL = 100;

// 지금 한국 시각 → { ymd: '2026-11-30', hm: '21:15' }
export function nowIn(tz, date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date).map(x => [x.type, x.value]));
  return { ymd: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
}
const dayIndex = (start, ymd) => {
  const a = Date.UTC(...start.split('-').map((v, i) => +v - (i === 1 ? 1 : 0)));
  const b = Date.UTC(...ymd.split('-').map((v, i) => +v - (i === 1 ? 1 : 0)));
  return Math.round((b - a) / 864e5) + 1;
};

// 누구에게 무엇을 보낼지 정하기 (Firebase 없이 테스트할 수 있게 분리)
export function plan(doc, now) {
  const out = [];
  if (!doc || !doc.startDate) return out;
  const day = dayIndex(doc.startDate, now.ymd);
  if (day < 1 || day > TOTAL) return out;
  const goal = doc.goal || 100;
  for (const n of [1, 2]) {
    const o = n === 1 ? 2 : 1;
    const tokens = doc[`p${n}Push`] || [];
    const remind = doc[`p${n}Remind`] ?? '21:00';
    if (!tokens.length || !remind) continue;              // 이 사람은 알림을 안 켰음
    if (now.hm < remind) continue;                         // 아직 시각 전
    if (doc[`p${n}LastPush`] === now.ymd) continue;        // 오늘 이미 보냄
    const has = k => (doc[`p${k}Data`] || []).includes(day);
    const rest = (doc[`p${n}Pass`] || []).includes(day);
    if (has(n) || rest) continue;                          // 오늘 이미 함
    const me = doc[`p${n}`] || {}, other = doc[`p${o}`] || {};
    const title = '⏰ 스쿼트할 시간이에요';
    const body = has(o)
      ? `${other.avatar || ''} ${other.name || '상대'}님은 벌써 했어요! 이제 ${me.name || ''}님 차례예요`.trim()
      : `오늘 ${goal}개 아직이에요. ${day}일째 도장 꾹 찍으러 가요!`;
    out.push({ n, tokens, title, body, day });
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
          data: { title: j.title, body: j.body, tag: `remind-${now.ymd}` },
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
    const upd = sent ? { [`p${j.n}LastPush`]: now.ymd } : {};
    if (bad.length) upd[`p${j.n}Push`] = admin.firestore.FieldValue.arrayRemove(...bad);   // 앱을 지운 폰 정리
    if (Object.keys(upd).length) await ref.set(upd, { merge: true });
    console.log(`  도전자 ${j.n}: ${sent}대에 보냄, 정리한 토큰 ${bad.length}개`);
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  main().catch(e => { console.error(e); process.exit(1); });
}
