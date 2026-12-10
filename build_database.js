const fs = require('fs');
const path = require('path');

const USER_AGENT = 'DonekAdamlarDBBuilder/1.0 (https://onrender.com)';

// Oyundaki tüm kulüpler (Takım Blokları)
const CLUBS = [
  // Süper Lig
  { id: 'Q495299', label: 'Galatasaray' },
  { id: 'Q6601875', label: 'Fenerbahçe' },
  { id: 'Q172567', label: 'Beşiktaş' },
  { id: 'Q192641', label: 'Trabzonspor' },
  { id: 'Q43710', label: 'Antalyaspor' },
  { id: 'Q857938', label: 'Başakşehir' },
  { id: 'Q372599', label: 'Sivasspor' },
  { id: 'Q513237', label: 'Konyaspor' },
  { id: 'Q216880', label: 'Göztepe' },
  { id: 'Q329596', label: 'Kasımpaşa' },
  { id: 'Q504964', label: 'Kayserispor' },
  { id: 'Q512872', label: 'Alanyaspor' },
  { id: 'Q370506', label: 'Samsunspor' },
  { id: 'Q430107', label: 'Adana Demirspor' },
  { id: 'Q218998', label: 'Gençlerbirliği' },
  { id: 'Q223438', label: 'Bursaspor' },
  { id: 'Q223448', label: 'MKE Ankaragücü' },
  { id: 'Q223453', label: 'Çaykur Rizespor' },
  // Premier League
  { id: 'Q18656', label: 'Manchester United' },
  { id: 'Q50602', label: 'Manchester City' },
  { id: 'Q9616', label: 'Chelsea' },
  { id: 'Q9617', label: 'Arsenal' },
  { id: 'Q1130849', label: 'Liverpool' },
  { id: 'Q18741', label: 'Tottenham Hotspur' },
  { id: 'Q18732', label: 'Aston Villa' },
  { id: 'Q18729', label: 'Newcastle United' },
  { id: 'Q18750', label: 'West Ham United' },
  { id: 'Q5794', label: 'Everton' },
  { id: 'Q19477', label: 'Leicester City' },
  // La Liga
  { id: 'Q7156', label: 'Barcelona' },
  { id: 'Q8682', label: 'Real Madrid' },
  { id: 'Q8701', label: 'Atlético Madrid' },
  { id: 'Q10372', label: 'Sevilla' },
  { id: 'Q10378', label: 'Valencia' },
  { id: 'Q12297', label: 'Villarreal' },
  { id: 'Q8673', label: 'Athletic Bilbao' },
  { id: 'Q10375', label: 'Real Sociedad' },
  { id: 'Q8705', label: 'Real Betis' },
  // Serie A
  { id: 'Q631', label: 'Inter' },
  { id: 'Q1543', label: 'Milan' },
  { id: 'Q1422', label: 'Juventus' },
  { id: 'Q2739', label: 'Roma' },
  { id: 'Q2641', label: 'Napoli' },
  { id: 'Q2609', label: 'Lazio' },
  { id: 'Q2052', label: 'Fiorentina' },
  { id: 'Q1893', label: 'Atalanta' },
  // Bundesliga
  { id: 'Q15789', label: 'Bayern Münih' },
  { id: 'Q41420', label: 'Borussia Dortmund' },
  { id: 'Q104765', label: 'Bayer Leverkusen' },
  { id: 'Q154191', label: 'RB Leipzig' },
  { id: 'Q38245', label: 'Eintracht Frankfurt' },
  { id: 'Q2228', label: 'VfB Stuttgart' },
  { id: 'Q44329', label: 'Schalke 04' },
  // Avrupa Devleri
  { id: 'Q483020', label: 'Paris Saint-Germain' },
  { id: 'Q48288', label: 'Olympique Lyonnais' },
  { id: 'Q132885', label: 'Olympique de Marseille' },
  { id: 'Q180323', label: 'AS Monaco' },
  { id: 'Q81888', label: 'Ajax' },
  { id: 'Q11934', label: 'PSV Eindhoven' },
  { id: 'Q124727', label: 'Feyenoord' },
  { id: 'Q128446', label: 'Porto' },
  { id: 'Q131499', label: 'Benfica' },
  { id: 'Q756784', label: 'Sporting CP' }
];

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function fetchLast30YearsForClub(club) {
  // 1996 ve sonrası oynamış (veya tarih bilgisi eksik olan) tüm futbolcular
  const sparql = `
    SELECT DISTINCT ?player ?playerLabel WHERE {
      ?player wdt:P31 wd:Q5 ;
              p:P54 ?st .
      ?st ps:P54 wd:${club.id} .
      OPTIONAL { ?st pq:P580 ?start . }
      OPTIONAL { ?st pq:P582 ?end . }
      FILTER (
        (!BOUND(?start) && !BOUND(?end)) ||
        (BOUND(?start) && YEAR(?start) >= 1996) ||
        (BOUND(?end) && YEAR(?end) >= 1996)
      )
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en,es,fr,de,it,pt". }
    }
    LIMIT 2500
  `;

  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
    signal: AbortSignal.timeout(20000)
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
}

async function main() {
  const outDir = path.join(__dirname, 'data');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const db = {};
  for (let i = 0; i < CLUBS.length; i++) {
    const club = CLUBS[i];
    try {
      const players = await fetchLast30YearsForClub(club);
      db[club.id] = { label: club.label, players };
      console.log(`[${i + 1}/${CLUBS.length}] ${club.label}: ${players.length} futbolcu`);
    } catch (err) {
      console.error(`[HATA] ${club.label}:`, err.message);
      db[club.id] = { label: club.label, players: [] };
    }
    await sleep(1200); // Wikidata limitine takılmamak için 1.2sn bekleme
  }

  const outPath = path.join(outDir, 'teams_30y.json');
  fs.writeFileSync(outPath, JSON.stringify(db, null, 2), 'utf8');
  console.log(`\nTamamlandı! Veritabanı kaydedildi: ${outPath}`);
}

main();
