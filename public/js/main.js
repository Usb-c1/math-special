const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

$('#theme').onclick = () => {
  const d = document.documentElement.dataset;
  d.theme = d.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.theme = d.theme; } catch (e) {}
};
$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', $('#side').classList.toggle('open'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#side').classList.remove('open'); });

function burst(x, y, n = 14, r = 90) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'p';
    p.textContent = i % 2 ? '★' : '';
    p.style.cssText = `left:${x}px;top:${y}px;${i % 2 ? 'color' : 'background'}:${['#7c4dff', '#12b5a6', '#ff6f59', '#ffc83d', '#7ed9a2'][i % 5]}`;
    document.body.append(p);
    p.animate([{}, { transform: `translate(${rnd(-r, r)}px,${rnd(-r, r)}px) rotate(300deg)`, opacity: 0 }], 700).onfinish = () => p.remove();
  }
}

const tips = ['Pi günü 14 Mart’ta kutlanır.', 'Karekök, “hangi sayının karesi?” diye sorar.', '3-4-5 bir dik üçgendir.', 'Yanlışın, sıradaki çalışma konunu gösterir.', 'Sonsuz bir sayı değil, sınırsızlık fikridir.', 'Takılırsan nefes al ve verilenleri yaz.'];
let tipTimer;
['π', '√x', 'a²+b²=c²', 'x+y', '∞', '∑'].forEach((f, i) => {
  const b = document.createElement('button');
  b.className = 'f ' + (i % 2 ? 'r' : 'l');
  b.textContent = f;
  b.style.cssText = `top:${10 + i * 14}%;animation-delay:-${i}s`;
  b.onclick = e => {
    b.classList.add('spin');
    b.onanimationend = () => b.classList.remove('spin');
    burst(e.clientX, e.clientY);
    $('#tip').textContent = tips[i];
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => ($('#tip').textContent = ''), 4000);
  };
  $('#math').append(b);
});

$$('[data-msg]').forEach(i => {
  i.oninvalid = () => i.setCustomValidity(i.dataset.msg);
  i.oninput = i.onchange = () => i.setCustomValidity('');
});
$$('[data-confirm]').forEach(b => (b.onclick = () => confirm('Bu kayıt kalıcı olarak silinsin mi?')));
if ($('[data-party]')) burst(innerWidth / 2, 200, 60);

if ($('#start')) {
  $$('[data-tab]').forEach(t => (t.onclick = () => {
    $$('.tab').forEach(s => (s.hidden = s.id !== t.dataset.tab));
    $$('[data-tab]').forEach(x => x.classList.toggle('on', x === t));
  }));

  // A: Tebeşir Maratonu
  let pts = 0, combo = 0, end = 0, timer;
  const make = () => {
    const t = rnd(0, 3);
    if (t === 0) { const a = rnd(2, 5), b = rnd(2, 3); return [`${a}${b === 2 ? '²' : '³'} = ?`, a ** b]; }
    if (t === 1) { const a = rnd(4, 15); return [`√${a * a} = ?`, a]; }
    if (t === 2) { const x = rnd(2, 12), k = rnd(2, 6), c = rnd(1, 15); return [`${k}x + ${c} = ${k * x + c} ise x = ?`, x]; }
    const a = rnd(2, 6), b = rnd(2, 9), k = rnd(2, 6);
    return [`${a}/${b} = ${a * k}/x ise x = ?`, b * k];
  };
  const show = () => { $('#pts').textContent = pts; $('#combo').textContent = combo; };
  const ask = () => {
    const [text, answer] = make(), set = new Set([answer]);
    while (set.size < 4) { const d = answer + rnd(-6, 6); if (d > 0) set.add(d); }
    $('#qs').textContent = text;
    $('#opts').replaceChildren(...[...set].sort(() => Math.random() - 0.5).map(n => {
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = n;
      b.onclick = e => {
        if (Date.now() >= end) return;
        $$('#opts button').forEach(x => (x.disabled = true));
        if (n === answer) { combo++; pts = Math.min(2000, pts + 10 + Math.min(combo, 5) * 2); b.classList.add('good'); burst(e.clientX, e.clientY); }
        else { combo = 0; b.classList.add('bad'); }
        show();
        setTimeout(() => { if (Date.now() < end) ask(); }, 350);
      };
      return b;
    }));
  };
  $('#start').onclick = () => {
    pts = combo = 0; end = Date.now() + 60000; show();
    $('#start').hidden = $('#save').hidden = true;
    $('#msg').textContent = '';
    ask();
    timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      $('#time').textContent = left;
      if (!left) {
        clearInterval(timer);
        $('#qs').textContent = `Süre bitti! Puanın: ${pts}`;
        $('#opts').replaceChildren();
        $('#start').hidden = $('#save').hidden = false;
      }
    }, 200);
  };
  $('#save').onsubmit = async e => {
    e.preventDefault();
    const btn = $('#save button');
    btn.disabled = true;
    try {
      const r = await fetch('/api/scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nick: $('#nick').value, score: pts }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      $('#board').replaceChildren(...data.map(s => Object.assign(document.createElement('li'), { textContent: `${s.nick}: ${s.score}` })));
      $('#save').hidden = true;
      $('#msg').textContent = 'Skorun kaydedildi.';
    } catch (err) { $('#msg').textContent = 'Skor kaydedilemedi. Takma adını kontrol edip tekrar dene.'; }
    btn.disabled = false;
  };

  // B: PDR testi (seçenek sırası: bilgi, kaygı, planlama)
  const quiz = [
    ['Yanlışlar en çok neden oluyor?', 'Konuyu bilmemek', 'Heyecanlanıp karıştırmak', 'Tekrar yapmamış olmak'],
    ['Denemede ne yaşanıyor?', 'Sorular yabancı geliyor', 'Süre baskısıyla donup kalıyor', 'Turlama planı yok'],
    ['Evde ders çalışırken?', 'Temel işlemlerde takılıyor', '“Yapamayacağım” diyor', 'Ne çalışacağını bilmiyor'],
    ['Sınavdan sonra en sık cümle?', '“Bu konuyu anlamadım”', '“Biliyordum ama yapamadım”', '“Yetiştiremedim, hazırlanmadım”'],
    ['En çok hangi destek gerekli?', 'Konu anlatımı', 'Sakin kalma ve özgüven', 'Haftalık program']
  ];
  const kinds = [['Bilgi Eksiği', 'sun'], ['Sınav Kaygısı / Süre Freni', 'coral'], ['Planlama İhtiyacı', 'teal']];
  let step = 0, tally = [0, 0, 0];
  const button = (label, cls, fn) => Object.assign(document.createElement('button'), { className: 'btn ' + cls, textContent: label, onclick: fn });
  const head = t => Object.assign(document.createElement('h3'), { textContent: t });
  const render = () => {
    const box = $('#quiz');
    if (step < quiz.length) {
      const [question, ...opts] = quiz[step];
      box.replaceChildren(head(`${step + 1}/5: ${question}`), ...opts.map((o, i) => button(o, '', () => { tally[i]++; step++; render(); })));
    } else {
      const max = Math.max(...tally), top = kinds.filter((_, i) => tally[i] === max), label = top.map(k => k[0]).join(' + ');
      box.replaceChildren(head('Öne çıkan ihtiyaç'),
        ...top.map(k => Object.assign(document.createElement('p'), { className: 'btn ' + k[1], textContent: '🏅 ' + k[0] })),
        document.createElement('br'),
        button('Sonucu görüşme formuna aktar', 'on', () => (location.href = '/iletisim?not=' + encodeURIComponent('PDR testi sonucu: ' + label))),
        button('Testi yeniden çöz', '', () => { step = 0; tally = [0, 0, 0]; render(); }));
    }
  };
  render();

  // C: Net analizi
  const d = $('#d'), y = $('#y');
  const calc = e => {
    if (+d.value + +y.value > 20) (e.target === d ? y : d).value = 20 - e.target.value;
    const net = d.value - y.value / 3, pct = Math.max(0, net) * 5;
    $('#dv').textContent = d.value; $('#yv').textContent = y.value;
    $('#net').textContent = net.toFixed(2);
    $('#fill').style.width = $('#rocket').style.left = pct + '%';
    $('#advice').textContent = net < 7 ? 'Başlangıç seviyesi: Tek bir temel konu seç ve küçük hedefle başla.'
      : net < 14 ? 'Yükseliş: Yanlışlarını bilgi, dikkat ve süre diye ayır.'
      : 'Roket modu: Süreli denemelerle sakinliğini ve turlama planını koru.';
  };
  d.oninput = y.oninput = calc;
  calc({ target: d });
}

// Masaüstü tıklama parçacıkları
const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
document.addEventListener('pointerdown', e => { if (finePointer.matches && e.button === 0) burst(e.clientX, e.clientY, 6, 40); });

const today = Math.floor((Date.now() + 3 * 3600e3) / 864e5); // Türkiye saatine göre gün
if ($('#count')) {
  let year = 2027, exam = Date.UTC(2027, 5, 13) / 864e5, guess = false; // MEB takvimi: 13 Haziran 2027
  while (exam < today) { // sonraki yıllar: Haziran'ın ikinci pazarı (tahmin)
    const first = new Date(Date.UTC(++year, 5, 1)).getUTCDay();
    exam = Date.UTC(year, 5, 8 + (7 - first) % 7) / 864e5;
    guess = true;
  }
  $('#days').textContent = exam - today;
  $('#examdate').textContent = new Date(exam * 864e5).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) + (guess ? ' (tahmini)' : '');
  const quotes = ['Kaygı hissetmen, başaramayacağın anlamına gelmez.', 'Bir yanlış, sana neye çalışacağını gösterir.', 'Kendini başkasıyla değil, dünkü halinle kıyasla.', 'Mola vermek de planın bir parçasıdır.', 'Derin bir nefes al; sıradaki tek soruya bak.'];
  let n = Math.floor(Math.random() * 5);
  try { n = (Number(localStorage.quote || -1) + 1) % 5; localStorage.quote = n; } catch (e) {}
  $('#quote').textContent = quotes[n];
}
if ($('#daily')) {
  // Her satır: soru, doğru şık, iki yanlış şık, ipucu
  const pool = [
    ['2³ · 2² = ?', '2⁵', '2⁶', '4⁵', 'Tabanlar aynıysa çarpmada üsler toplanır.'],
    ['√48 = ?', '4√3', '6√2', '3√4', '48 = 16 · 3 olduğundan 4 kök dışına çıkar.'],
    ['3x − 5 = 16 ise x = ?', '7', '5', '9', 'İki tarafa 5 ekle, sonra 3’e böl.'],
    ['3 kırmızı ve 5 mavi toptan birinin kırmızı gelme olasılığı?', '3/8', '3/5', '5/8', 'İstenen durum sayısını tüm durum sayısına böl.'],
    ['(x + 3)² = ?', 'x² + 6x + 9', 'x² + 9', 'x² + 3x + 9', 'Ortadaki terim 2 · x · 3 olur.']
  ];
  let q = today % pool.length;
  const load = () => {
    const [question, right, w1, w2, hint] = pool[q];
    $('#dq').textContent = question;
    $('#dh').textContent = '';
    $('#do').replaceChildren(...[right, w1, w2].sort(() => Math.random() - 0.5).map(o => {
      const b = Object.assign(document.createElement('button'), { className: 'btn', textContent: o });
      b.onclick = () => {
        $$('#do button').forEach(x => { x.disabled = true; if (x.textContent === right) x.classList.add('good'); });
        if (o !== right) b.classList.add('bad');
        $('#dh').textContent = (o === right ? 'Doğru! ' : 'Bu sefer olmadı. ') + hint;
      };
      return b;
    }));
  };
  $('#next').onclick = () => { q = (q + 1) % pool.length; load(); };
  load();
}
