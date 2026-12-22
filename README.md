# MathCraft

## Kurulum
1. Node.js 18+ kurun.
2. `npm install`
3. `.env.example` dosyasını `.env` olarak kopyalayıp Neon bağlantınızı ve güçlü şifrelerinizi yazın.
4. `npm start`, ardından http://localhost:3000

Tablolar ve örnek veriler ilk açılışta oluşur. Logo için `public/images/logo.png` ekleyip sunucuyu yeniden başlatın.

## Yapı
    db.js  server.js  package.json  .env.example  .gitignore
    public/css/style.css  public/js/main.js  public/images/
    views/ head, foot, home, dersler, oyunlar, yazilar, yazi, iletisim, login, admin (.ejs)

## Canlıya almadan önce
- Örnek talepleri ve skorları panelden silin, ders ve yazı metinlerini onaylayın.
- KVKK aydınlatma metni ekleyin (öğrenci ve veli verisi toplanıyor).
- HTTPS kullanın. Oturumlar bellekte tutulur; birden çok sunucu için kalıcı oturum deposu gerekir.
- Skorlar tarayıcıda hesaplandığı için hileye açıktır; uygunsuz kayıtları panelden silin.
- Daha güvenli bağlantı için `db.js` içinde `rejectUnauthorized: true` yapın (Neon sertifikası geçerlidir).

## Hızlı Yaz
`.env` içindeki `WHATSAPP_NUMBER` doluysa `/whatsapp` WhatsApp’a yönlendirir. Numara sayfa kaynağında görünmez, ancak butona tıklayan kişi görür.
