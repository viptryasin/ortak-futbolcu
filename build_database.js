const fs = require('fs');
const path = require('path');

const USER_AGENT = 'DonekAdamlarDBBuilder/4.0 (https://onrender.com)';

const CLUBS = [
  // Süper Lig
  { id: 'Q495299', label: 'Galatasaray' },
  { id: 'Q6601875', label: 'Fenerbahçe' },
  { id: 'Q172567', label: 'Beşiktaş' },
  { id: 'Q192641', label: 'Trabzonspor' },
  { id: 'Q43710', label: 'Antalyaspor' },
  { id: 'Q857938', label: 'Başakşehir', searchName: 'İstanbul Başakşehir F.K.' },
  { id: 'Q372599', label: 'Sivasspor' },
  { id: 'Q513237', label: 'Konyaspor' },
  { id: 'Q216880', label: 'Göztepe', searchName: 'Göztepe S.K.' },
  { id: 'Q329596', label: 'Kasımpaşa', searchName: 'Kasımpaşa S.K.' },
  { id: 'Q504964', label: 'Kayserispor' },
  { id: 'Q512872', label: 'Alanyaspor' },
  { id: 'Q370506', label: 'Samsunspor', searchName: 'Samsunspor' },
  { id: 'Q430107', label: 'Adana Demirspor' },
  { id: 'Q218998', label: 'Gençlerbirliği', searchName: 'Gençlerbirliği S.K.' },
  { id: 'Q223438', label: 'Bursaspor' },
  { id: 'Q223448', label: 'MKE Ankaragücü' },
  { id: 'Q223453', label: 'Çaykur Rizespor' },
  // Premier League
  { id: 'Q18656', label: 'Manchester United' },
  { id: 'Q50602', label: 'Manchester City' },
  { id: 'Q9616', label: 'Chelsea', searchName: 'Chelsea F.C.' },
  { id: 'Q9617', label: 'Arsenal', searchName: 'Arsenal F.C.' },
  { id: 'Q1130849', label: 'Liverpool', searchName: 'Liverpool F.C.' },
  { id: 'Q18741', label: 'Tottenham Hotspur' },
  { id: 'Q18732', label: 'Aston Villa' },
  { id: 'Q18729', label: 'Newcastle United' },
  { id: 'Q18750', label: 'West Ham United' },
  { id: 'Q5794', label: 'Everton', searchName: 'Everton F.C.' },
  { id: 'Q19477', label: 'Leicester City' },
  // La Liga
  { id: 'Q7156', label: 'Barcelona', searchName: 'FC Barcelona' },
  { id: 'Q8682', label: 'Real Madrid' },
  { id: 'Q8701', label: 'Atlético Madrid' },
  { id: 'Q10372', label: 'Sevilla', searchName: 'Sevilla FC' },
  { id: 'Q10378', label: 'Valencia', searchName: 'Valencia CF' },
  { id: 'Q12297', label: 'Villarreal', searchName: 'Villarreal CF' },
  { id: 'Q8673', label: 'Athletic Bilbao', searchName: 'Athletic Bilbao' },
  { id: 'Q10375', label: 'Real Sociedad' },
  { id: 'Q8705', label: 'Real Betis' },
  // Serie A
  { id: 'Q631', label: 'Inter', searchName: 'Inter Milan' },
  { id: 'Q1543', label: 'Milan', searchName: 'AC Milan' },
  { id: 'Q1422', label: 'Juventus', searchName: 'Juventus F.C.' },
  { id: 'Q2739', label: 'Roma', searchName: 'AS Roma' },
  { id: 'Q2641', label: 'Napoli', searchName: 'SSC Napoli' },
  { id: 'Q2609', label: 'Lazio', searchName: 'SS Lazio' },
  { id: 'Q2052', label: 'Fiorentina', searchName: 'ACF Fiorentina' },
  { id: 'Q1893', label: 'Atalanta', searchName: 'Atalanta BC' },
  // Bundesliga
  { id: 'Q15789', label: 'Bayern Münih', searchName: 'FC Bayern Munich' },
  { id: 'Q41420', label: 'Borussia Dortmund' },
  { id: 'Q104765', label: 'Bayer Leverkusen' },
  { id: 'Q154191', label: 'RB Leipzig' },
  { id: 'Q38245', label: 'Eintracht Frankfurt' },
  { id: 'Q2228', label: 'VfB Stuttgart' },
  { id: 'Q44329', label: 'Schalke 04', searchName: 'FC Schalke 04' },
  // Avrupa Devleri
  { id: 'Q483020', label: 'Paris Saint-Germain' },
  { id: 'Q48288', label: 'Olympique Lyonnais' },
  { id: 'Q132885', label: 'Olympique de Marseille' },
  { id: 'Q180323', label: 'AS Monaco' },
  { id: 'Q81888', label: 'Ajax', searchName: 'AFC Ajax' },
  { id: 'Q11934', label: 'PSV Eindhoven' },
  { id: 'Q124727', label: 'Feyenoord' },
  { id: 'Q128446', label: 'Porto', searchName: 'FC Porto' },
  { id: 'Q131499', label: 'Benfica', searchName: 'S.L. Benfica' },
  { id: 'Q756784', label: 'Sporting CP' }
];

const KNOWN_IDS = new Set(CLUBS.map(c => c.id));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Birden fazla aday Q-kodu döndür (en çok futbolcusu olanı bulmak için)
async function findCandidateQids(searchTerm, currentId) {
  const candidates = [];
  const seen = new Set([currentId]);

  for (const lang of ['en', 'tr']) {
    try {
      const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(searchTerm)}&language=${lang}&format=json&limit=6`;
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
      const data = await res.json();
      for (const item of data.search || []) {
        if (seen.has(item.id)) continue;
        // Başka bir kulübün kayıtlı ID'sini yanlışlıkla çalma
        if (KNOWN_IDS.has(item.id)) continue;
        const desc = (item.description || '').toLowerCase();
        if (desc.includes('football') || desc.includes('soccer') || desc.includes('futbol') || desc.includes('sports club') || desc.includes('spor kulübü')) {
          seen.add(item.id);
          candidates.push(item.id);
        }
      }
    } catch {}
    if (candidates.length >= 4) break;
  }

  return candidates.slice(0, 4);
}

async function queryPlayersByQid(qid, attempt = 1) {
  const sparql = `
    SELECT DISTINCT ?player ?playerLabel WHERE {
      ?player wdt:P54 wd:${qid} .
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
    }
    LIMIT 1500
  `;

  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
      signal: AbortSignal.timeout(25000)
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const players = [];
    const seen = new Set();
    for (const b of data.results?.bindings || []) {
      const id = b.player?.value?.split('/').pop();
      const name = b.playerLabel?.value;
      if (!id || !name || /^Q\d+$/.test(name) || seen.has(id)) continue;
      seen.add(id);
      players.push({ id, name });
    }
    return players;
  } catch (err) {
    if (attempt < 3) {
      await sleep(2500);
      return queryPlayersByQid(qid, attempt + 1);
    }
    throw err;
  }
}

async function main() {
  const outDir = path.join(__dirname, 'data');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const db = {};
  for (let i = 0; i < CLUBS.length; i++) {
    const club = CLUBS[i];
    try {
      let bestPlayers = await queryPlayersByQid(club.id);
      let usedQid = club.id;

      // 30'dan az futbolcu döndüyse adayları tara, en kalabalık kadroyu seç
      if (bestPlayers.length < 30) {
        const candidates = await findCandidateQids(club.searchName || club.label, club.id);
        for (const candQid of candidates) {
          await sleep(700);
          try {
            const candPlayers = await queryPlayersByQid(candQid);
            if (candPlayers.length > bestPlayers.length) {
              bestPlayers = candPlayers;
              usedQid = candQid;
            }
            if (bestPlayers.length >= 150) break;
          } catch {}
        }
      }

      if (usedQid !== club.id) {
        console.log(`[${i + 1}/${CLUBS.length}] ${club.label} (oto-düzeltildi: ${usedQid}): ${bestPlayers.length} futbolcu`);
      } else {
        console.log(`[${i + 1}/${CLUBS.length}] ${club.label}: ${bestPlayers.length} futbolcu`);
      }

      db[club.id] = { label: club.label, players: bestPlayers };
    } catch (err) {
      console.error(`[HATA] ${club.label}:`, err.message);
      db[club.id] = { label: club.label, players: [] };
    }
    await sleep(900);
  }

  const outPath = path.join(outDir, 'teams_30y.json');
  fs.writeFileSync(outPath, JSON.stringify(db, null, 2), 'utf8');
  console.log(`\nTamamlandı! Veritabanı kaydedildi: ${outPath}`);
}

main();
