# MiraNovel

[Deutsch](README.md) | [English](README.en.md) | **Türkçe**

MiraNovel, romanlar ve diğer uzun metinleri yazmak, planlamak ve gözden geçirmek için geliştirilmiş bir masaüstü uygulamasıdır. Eser metinleri, karakterler ve araştırmalar yerel bir projede bir arada tutulur. İsteğe bağlı yapay zekâ özellikleri için yerel veya harici bir sağlayıcı yapılandırabilirsiniz.

## MiraNovel ile neler yapabilirsiniz?

- **Eserinizi düzenleyin.** Bölümleri, sahneleri ve notları proje ağacında sürükleyip bırakarak düzenleyin. Editör, mantar pano ve taslak görünümü arasında geçiş yapın veya tüm projede arama yapın.
- **Odaklanarak yazın.** Daktilo modunu, odaklanma görünümünü ve bölünmüş editörü kullanın. Yazma hedefleri ve istatistiklerle ilerlemenizi takip edin.
- **Karakterleri ve olay örgüsünü planlayın.** Karakter ve mekân profilleri oluşturun, ilişkileri ve olayları atlasa kaydedin, kaynaklarınızı araştırma bölümünde saklayın.
- **Metinlerinizi gözden geçirin.** Yerel yazım ve üslup denetimini, yazar sözlüğünü ve sesli okuma özelliğini kullanın. Anlık görüntüler (snapshots) ile sahnelerin önceki sürümlerini karşılaştırın.
- **Projelerinizi yedekleyin ve aktarın.** Projeleri `.miranovel` dosyaları olarak kaydedin, otomatik yedeklemeyi yapılandırın veya mevcut bir Scrivener projesini içe aktarın.
- **Eserlerinizi paylaşın.** DOCX, EPUB 3, Markdown veya RTF biçimlerinde dışa aktarın. Kitap dizgisi için baskı önizleme ve Typst ile PDF çıktısı mevcuttur. Deneme okurları için özel bir dışa aktarma seçeneği de bulunur.

## İlk adımlar

MiraNovel'i başlatın ve yeni bir proje oluşturun, mevcut bir `.miranovel` dosyasını açın veya bir Scrivener projesini içe aktarın. Proje ağacında ilk bölümlerinizi ve sahnelerinizi oluşturun. Dışa aktarma önizlemesinde eserin hangi bölümlerinin dışa aktarılacağını seçebilirsiniz.

## Kaynak koddan çalıştırma

Git, Node.js (20.x serisinde 20.19 veya üzeri ya da 22.12 ve sonrası), Cargo ile Rust ve [işletim sisteminize uygun Tauri sistem gereksinimleri](https://v2.tauri.app/start/prerequisites/) gereklidir.

```bash
git clone https://github.com/MiraSystem/MiraNovel.git
cd MiraNovel
npm ci
npm run tauri dev
```

PDF çıktıları için Typst komut satırı aracı gereklidir. Paketle birlikte gelmiyorsa Typst'i kurun ve `typst` komutunun `PATH` içinde bulunduğundan emin olun.

Masaüstü uygulamasını `npm run tauri build` komutuyla derleyebilirsiniz. İmzalı bir Windows paketi için [Tauri yapılandırmasında](src-tauri/tauri.conf.json) kendi kod imzalama sertifikanızı tanımlamanız gerekir.

## Geliştirme

Kullanıcı arayüzü [`src/`](src/) dizininde yer alır ve React, TypeScript, Vite, Tailwind CSS ve Tiptap kullanır. Masaüstü entegrasyonu ve yerel işlemler [`src-tauri/`](src-tauri/) dizininde yer alır ve Tauri 2, Rust ve SQLite kullanır.

```bash
npm test
npm run build
cd src-tauri
cargo fmt --check
cargo clippy -- -D warnings
cargo test
```

Hata bildirimlerinizi ve önerilerinizi [GitHub Issues](https://github.com/MiraSystem/MiraNovel/issues) üzerinden iletebilirsiniz.

## Lisans ve ticari kullanım

- **Ücretsiz:** Kişisel ve ticari olmayan kullanım ücretsizdir. Kendi edebî eserlerinizi kendi sorumluluğunuz altında yazıyorsanız, ticari lisans satın almadan bunları yayımlayabilir ve satabilirsiniz.
- **Tek seferlik lisans ücreti:** Şirketlerde, yayınevlerinde veya müşteri siparişleri kapsamında kullanım gibi ticari kullanımlar için geçerlidir. Lisans koşullarında belirli kurumlara yönelik istisnalar açıklanır. Ticari lisans şirket veya bağımsız çalışan kişi başına geçerlidir. Şirketlerde, çalışanların ilgili şirket adına yaptıkları işleri kapsar. Düzenli abonelik ücreti yoktur.
- **Talep üzerine fiyatlandırma:** Ticari lisans için [GitHub Issues](https://github.com/MiraSystem/MiraNovel/issues) üzerinden fiyat teklifi isteyebilirsiniz.

[Lisans koşulları](LICENSE), MiraNovel'e özgü yeni değişiklikler için geçerlidir. Daha önce [MIT lisansı](licenses/MIT.txt) altında yayımlanmış kod, ticari kullanım dâhil olmak üzere MIT lisansı kapsamında kullanılmaya devam edilebilir. Birlikte sunulan sözlükler ve diğer üçüncü taraf bileşenler kendi lisanslarına tabidir.
