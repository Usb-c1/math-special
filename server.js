require('dotenv').config();
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const express = require('express'), session = require('express-session');


const missing = ['DATABASE_URL', 'ADMIN_USER', 'ADMIN_PASS', 'SESSION_SECRET', 'PORT'].filter(k => !process.env[k]);
if (missing.length) { console.error('.env eksik: ' + missing.join(', ')); process.exit(1); }
const { q, init } = require('./db');

const DISTRICTS = {
  Anadolu: 'Adalar,Ataşehir,Beykoz,Çekmeköy,Kadıköy,Kartal,Maltepe,Pendik,Sancaktepe,Sultanbeyli,Şile,Tuzla,Ümraniye,Üsküdar'.split(','),
  Avrupa: 'Arnavutköy,Avcılar,Bağcılar,Bahçelievler,Bakırköy,Başakşehir,Bayrampaşa,Beşiktaş,Beylikdüzü,Beyoğlu,Büyükçekmece,Çatalca,Esenler,Esenyurt,Eyüpsultan,Fatih,Gaziosmanpaşa,Güngören,Kağıthane,Küçükçekmece,Sarıyer,Silivri,Sultangazi,Şişli,Zeytinburnu'.split(',')
};
const TYPES = ['Evde', 'Online', 'Koçluk', 'Kamp'], STATUSES = ['Yeni', 'İletişime Geçildi', 'Ders Planlandı'];
const FORMS = { articles: ['title', 'category', 'summary', 'body'], services: ['title', 'type', 'duration', 'description'] };
const text = v => String(v ?? '').trim();
const isId = v => /^\d{1,9}$/.test(v);

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);
app.locals.hasLogo = fs.existsSync(path.join(__dirname, 'public/images/logo.png'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded(), express.json());
app.use(session({ secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: 'auto', maxAge: 4 * 3600e3 } }));
app.use((req, res, next) => { res.locals.path = req.path; next(); });

const topScores = () => q('SELECT id,nick,score FROM scores ORDER BY score DESC, id LIMIT 10');
app.get('/', (req, res) => res.render('home'));
// Numara yalnızca sunucuda (.env) durur, sayfa kaynağına yazılmaz.
app.get('/whatsapp', (req, res) => {
  let n = text(process.env.WHATSAPP_NUMBER).replace(/\D/g, '');
  if (/^0?5\d{9}$/.test(n)) n = '90' + n.slice(-10);
  const msg = encodeURIComponent('Merhaba, MathCraft LGS matematik dersleri hakkında bilgi almak istiyorum.');
  res.set('Cache-Control', 'no-store').redirect(n ? `https://wa.me/${n}?text=${msg}` : '/iletisim');
});
app.get('/dersler', async (req, res) => {
  const tur = TYPES.includes(req.query.tur) ? req.query.tur : '';
  const list = await q("SELECT * FROM services WHERE $1='' OR type=$1 ORDER BY id", [tur]);
  res.render('dersler', { list, tur, TYPES });
});
app.get('/oyunlar', async (req, res) => res.render('oyunlar', { scores: await topScores() }));
app.get('/api/scores', async (req, res) => res.json(await topScores()));
app.post('/api/scores', async (req, res) => {
  const nick = text(req.body?.nick), score = req.body?.score;
  if (nick.length < 2 || nick.length > 20 || !Number.isInteger(score) || score < 0 || score > 2000)
    return res.status(400).json({ error: 'Takma ad 2–20 karakter olmalı ve skor geçerli olmalı.' });
  await q('INSERT INTO scores(nick,score) VALUES($1,$2)', [nick, score]);
  res.status(201).json(await topScores());
});
app.get('/yazilar', async (req, res) => {
  const s = text(req.query.q), k = text(req.query.kategori);
  const list = await q("SELECT * FROM articles WHERE ($1='' OR title ILIKE '%'||$1||'%' OR body ILIKE '%'||$1||'%') AND ($2='' OR category=$2) ORDER BY id DESC", [s, k]);
  const cats = await q('SELECT DISTINCT category FROM articles ORDER BY 1');
  res.render('yazilar', { list, cats, s, k });
});
app.get('/yazilar/:id', async (req, res, next) => {
  const [a] = isId(req.params.id) ? await q('SELECT * FROM articles WHERE id=$1', [req.params.id]) : [];
  if (!a) return next();
  res.render('yazi', { a });
});

const contact = (res, extra) => res.render('iletisim', { DISTRICTS, errors: [], v: {}, ok: false, ...extra });
app.get('/iletisim', (req, res) => contact(res, { ok: req.query.ok === '1', v: { note: text(req.query.not).slice(0, 1000) } }));
app.post('/iletisim', async (req, res) => {
  const v = {};
  for (const k of ['name', 'phone', 'email', 'grade', 'lesson', 'area', 'note']) v[k] = text(req.body?.[k]);
  const phone = v.phone.replace(/[\s()+-]/g, ''), [side, district] = v.area.split('|');
  const errors = [
    [/^(?=.*\s)[\p{L} .'-]{5,60}$/u.test(v.name), 'Ad ve soyadı birlikte yazın (5–60 harf).'],
    [/^(90|0)?5\d{9}$/.test(phone), 'Cep telefonunu 05XX XXX XX XX biçiminde yazın.'],
    [v.email.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email), 'Geçerli bir e-posta adresi yazın.'],
    [['5', '6', '7', '8'].includes(v.grade), 'Sınıf seçin.'],
    [['Evde Birebir', 'Online'].includes(v.lesson), 'Ders türü seçin.'],
    [Object.hasOwn(DISTRICTS, side) && DISTRICTS[side].includes(district), 'Yaka ve ilçe seçin.'],
    [v.note.length <= 1000, 'Mesaj en fazla 1000 karakter olabilir.']
  ].filter(([ok]) => !ok).map(([, m]) => m);
  if (errors.length) return contact(res.status(400), { errors, v });
  await q('INSERT INTO inquiries(name,phone,email,grade,lesson,side,district,note) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
    [v.name, phone, v.email, v.grade, v.lesson, side, district, v.note]);
  res.redirect('/iletisim?ok=1');
});

const same = (a, b) => crypto.timingSafeEqual(...[a, b].map(x => crypto.createHash('sha256').update(x).digest()));
let fails = 0; setInterval(() => (fails = 0), 15 * 60e3).unref();
app.get('/admin/login', (req, res) => res.render('login', { error: '' }));
app.post('/admin/login', (req, res, next) => {
  if (fails >= 10) return res.status(429).render('login', { error: 'Çok fazla deneme. 15 dakika sonra tekrar deneyin.' });
  const u = same(text(req.body?.user), process.env.ADMIN_USER), p = same(String(req.body?.pass ?? ''), process.env.ADMIN_PASS);
  if (!u || !p) { fails++; return res.status(401).render('login', { error: 'Kullanıcı adı veya şifre hatalı.' }); }
  req.session.regenerate(err => { if (err) return next(err); req.session.admin = true; res.redirect('/admin'); });
});
app.use('/admin', (req, res, next) => (req.session.admin ? next() : res.redirect('/admin/login')));
app.post('/admin/logout', (req, res) => req.session.destroy(() => res.redirect('/')));
app.get('/admin', async (req, res) => {
  const all = t => q(`SELECT * FROM ${t} ORDER BY id DESC`);
  res.render('admin', { FORMS, TYPES, STATUSES, data: { articles: await all('articles'), services: await all('services') },
    inquiries: await all('inquiries'), scores: await all('scores') });
});
// Tablo ve sütun adları yalnızca bu beyaz listelerden gelir.
app.post('/admin/inquiries/:id', async (req, res) => {
  if (isId(req.params.id) && STATUSES.includes(req.body?.status))
    await q('UPDATE inquiries SET status=$1 WHERE id=$2', [req.body.status, req.params.id]);
  res.redirect('/admin');
});
app.post('/admin/:t/:id/sil', async (req, res, next) => {
  const { t, id } = req.params;
  if (!['articles', 'services', 'inquiries', 'scores'].includes(t) || !isId(id)) return next();
  await q(`DELETE FROM ${t} WHERE id=$1`, [id]);
  res.redirect('/admin');
});
app.post(['/admin/:t', '/admin/:t/:id'], async (req, res, next) => {
  const { t, id } = req.params, cols = Object.hasOwn(FORMS, t) && FORMS[t];
  if (!cols || (id && !isId(id))) return next();
  const vals = cols.map(c => text(req.body?.[c]));
  if (vals.some(x => !x) || (t === 'services' && !TYPES.includes(req.body.type))) return res.status(400).send('Tüm alanları doğru doldurun.');
  if (id) await q(`UPDATE ${t} SET ${cols.map((c, i) => `${c}=$${i + 1}`)} WHERE id=$${cols.length + 1}`, [...vals, id]);
  else await q(`INSERT INTO ${t}(${cols}) VALUES(${cols.map((_, i) => '$' + (i + 1))})`, vals);
  res.redirect('/admin');
});

app.use((req, res) => res.status(404).send('Sayfa bulunamadı. <a href="/">Ana sayfaya dön</a>'));
app.use((err, req, res, next) => { console.error(err); res.status(500).send('Bir sorun oluştu. Lütfen tekrar deneyin.'); });

init().then(() => app.listen(process.env.PORT, () => console.log('MathCraft: ' + process.env.PORT)))
  .catch(e => { console.error('Veritabanı hatası:', e.message); process.exit(1); });
