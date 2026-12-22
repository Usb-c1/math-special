const { Pool } = require('pg');
const url = new URL(process.env.DATABASE_URL);
url.searchParams.delete('sslmode'); // aşağıdaki ssl ayarı geçerli olsun
const pool = new Pool({ connectionString: url.toString(), ssl: { rejectUnauthorized: false } });
const q = async (sql, p) => (await pool.query(sql, p)).rows;

async function seed(table, cols, rows) {
  const [{ n }] = await q(`SELECT COUNT(*)::int n FROM ${table}`);
  if (n) return;
  for (const r of rows) await q(`INSERT INTO ${table}(${cols}) VALUES(${r.map((_, i) => '$' + (i + 1))})`, r);
}

async function init() {
  const id = 'id SERIAL PRIMARY KEY, created_at TIMESTAMPTZ DEFAULT now()';
  await q(`CREATE TABLE IF NOT EXISTS services(${id}, title TEXT, type TEXT, duration TEXT, description TEXT)`);
  await q(`CREATE TABLE IF NOT EXISTS articles(${id}, title TEXT, category TEXT, summary TEXT, body TEXT)`);
  await q(`CREATE TABLE IF NOT EXISTS inquiries(${id}, name TEXT, phone TEXT, email TEXT, grade TEXT, lesson TEXT, side TEXT, district TEXT, note TEXT, status TEXT DEFAULT 'Yeni')`);
  await q(`CREATE TABLE IF NOT EXISTS scores(${id}, nick TEXT, score INT)`);

  await seed('services', 'title,type,duration,description', [
    ['Evde Birebir LGS Matematik', 'Evde', 'Haftada 1–2 ders', 'Eksik kazanım analizi, yeni nesil soru çözümü ve kişiye özel takip.'],
    ['Online Canlı Ders', 'Online', 'Haftada 1–2 ders', 'Ortak dijital tahtada etkileşimli ders ve ders sonrası ödev takibi.'],
    ['Sınav Kaygısı & PDR Koçluğu', 'Koçluk', 'İhtiyaca göre', 'Dikkat, zaman yönetimi, özgüven ve çalışma planı desteği.'],
    ['Yaz/Tatil Hızlandırma Kampı', 'Kamp', 'Tatil döneminde yoğun program', 'Temel konuları onarma ve 8. sınıfa güçlü başlangıç.']
  ]);
  await seed('articles', 'title,category,summary,body', [
    ['Bildiğin soruyu neden yapamıyorsun?', 'Sınav Kaygısı', 'Kaygı, dikkati sorudan uzaklaştırabilir.', 'Kalbin hızlandığında dur ve yavaşça üç nefes al. Sonra soruda verilenleri altını çizerek yaz. İlk küçük adım, zihnini yeniden soruya bağlar.'],
    ['Üslü sayılarda 3 tuzak', 'Matematik', 'Taban, üs ve eksi işaretine dikkat.', '2³ ifadesi 6 değil 8 eder. (-3)² = 9 iken -3² = -9 olur. Tabanlar aynıysa çarpmada üsler toplanır.'],
    ['20 dakikalık çalışma bloğu', 'Planlama', 'Kısa ve net hedefler başlamayı kolaylaştırır.', 'Tek bir konu seç, telefonu başka odaya bırak, 20 dakika çalış ve 5 dakika mola ver. Sonunda yanlışlarını not et.'],
    ['Veliler için: Net yerine süreci sorun', 'Veli Rehberi', 'Evdeki dil, çocuğun sınava bakışını etkiler.', '“Kaç net yaptın?” yerine “Bugün hangi soru seni düşündürdü?” diye sorun. Çabayı görünür kılmak güveni destekler.']
  ]);
  await seed('scores', 'nick,score', [['PiUstası', 180], ['KökAvcısı', 140], ['TebeşirTozu', 110]]);
  await seed('inquiries', 'name,phone,email,grade,lesson,side,district,note', [
    ['Örnek Veli Bir', '05000000001', 'veli1@example.com', '8', 'Evde Birebir', 'Anadolu', 'Kadıköy', 'Örnek kayıt'],
    ['Örnek Veli İki', '05000000002', 'veli2@example.com', '7', 'Online', 'Avrupa', 'Beşiktaş', 'Örnek kayıt']
  ]);
}
module.exports = { q, init };
