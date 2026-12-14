# PlanHub — Kişisel Proje, Fikir ve Ajanda Platformu

Kişisel projelerin ilerlemesini, proje fikirlerini, aylık ajandayı, günlük yapılacakları ve notları tek bir şifre korumalı web platformunda toplayan Full-Stack uygulama.

## Özellikler

- **Güvenli Kimlik Doğrulama:** `bcryptjs` parola hashleme ve `JWT` oturum yönetimi ile çok kullanıcılı kayıt ve giriş sistemi.
- **Projeler & İlerleme Takibi:** Her proje için ayrı **Yapılacaklar** ve **Eklemeler & Özellikler** listeleri, otomatik ilerleme yüzdesi hesaplama ve duruma göre (`Aktif` / `Duraklatıldı` / `Tamamlandı`) otomatik sıralama.
- **Proje Fikirleri Defteri:** Geniş fikir yazma ve düzenleme alanı, şablon ekleme, etiketleme, 1–5 yıldız puanlama ve tek tıkla projeye dönüştürme.
- **Aylık Ajanda & Günlük Yapılacaklar:** Aylık takvim üzerinden ileri tarihli planlama; gün değiştikçe tamamlanmamış görevlerin otomatik olarak yeni güne devretmesi (rollover), tamamlananların ertesi gün temizlenmesi.
- **Not Defteri:** Sabitlenebilir not kartları.
- **Masaüstü Uygulaması Modu (Windows):** `PlanHub-Baslat.vbs` ve `PlanHub-App.ps1` ile konsol açmadan uygulama penceresinde başlatma ve pencere kapanınca sunucuyu otomatik sonlandırma.

## Teknoloji Yığını

- **Frontend:** React, Vite, Tailwind CSS, Lucide React
- **Backend:** Node.js, Express.js, SQLite (`node:sqlite`), JWT (`jsonwebtoken`), `bcryptjs`

## Kurulum ve Çalıştırma

```bash
npm install
npm run build
npm start
```

Uygulama varsayılan olarak `http://localhost:3001` adresinde çalışır. Geliştirme modu için:

```bash
npm run dev
```
