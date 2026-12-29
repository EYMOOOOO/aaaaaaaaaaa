import Link from "next/link";

export const metadata = {
  title: "Gizlilik Politikası | CodeShareLab",
  description: "CodeShareLab tarafından işlenen bilgiler ve saklama uygulamaları.",
};

export default function Gizlilik() {
  return (
    <main className="privacy-layout">
      <header className="header">
        <Link className="privacy-brand" href="/">CodeShareLab</Link>
        <Link className="about-link" href="/">Ana Sayfa</Link>
      </header>
      <article className="privacy-page">
        <h1>Gizlilik Politikası</h1>
        <p>Son güncelleme: 29 Aralık 2026</p>

        <p>
          CodeShareLab, kod parçacıklarını ve ZIP dosyalarını kaydetmek ve paylaşmak
          için kullanılan bir web uygulamasıdır. Bu politika, uygulamayı
          kullandığınızda hangi bilgilerin işlendiğini ve nasıl kullanıldığını açıklar.
        </p>

        <h2>İşlenen bilgiler</h2>
        <ul>
          <li>
            Google ile giriş yaptığınızda hesabınızı tanımak için Google tarafından
            sağlanan kullanıcı kimliği, ad ve e-posta bilgileri.
          </li>
          <li>
            Kaydetmeyi veya yüklemeyi seçtiğiniz kodlar, programlama dili bilgisi ve
            ZIP dosyaları.
          </li>
          <li>
            Uygulamanın çalışması ve güvenliği için barındırma ve altyapı
            sağlayıcılarının işleyebileceği teknik istek bilgileri.
          </li>
        </ul>

        <h2>Bilgilerin kullanımı ve saklanması</h2>
        <p>
          Hesap bilgileri oturum açma ve kayıtları hesabınızla ilişkilendirme;
          kaydettiğiniz kod ve ZIP dosyaları ise uygulamanın kayıt ve paylaşım
          özelliklerini sağlamak amacıyla kullanılır. Hesabınıza ait kayıtlar,
          siz uygulamadaki kayıt silme işlemini kullanana kadar saklanır.
        </p>
        <p>
          Kimlik doğrulama, veritabanı, dosya depolama ve canlı kod paylaşımı Supabase;
          uygulamanın barındırılması Vercel altyapısı üzerinden sağlanır. Google,
          yalnızca Google ile giriş işlemi için kullanılır.
        </p>

        <h2>Paylaşım</h2>
        <p>
          Canlı kod odasına, oda koduna sahip kişiler katılabilir ve odadaki kodu
          görebilir. ZIP dosyaları özel depoda tutulur. Oluşturulan paylaşım
          bağlantıları 7 gün geçerlidir; bağlantıya sahip kişiler bu süre içinde
          dosyayı indirebilir.
        </p>

        <h2>Kontrolünüz</h2>
        <p>
          Kaydettiğiniz kodları ve ZIP dosyalarını paylaşım çekmecesinden
          silebilirsiniz. Paylaşım bağlantısını yalnızca erişmesini istediğiniz
          kişilerle paylaşın ve hassas bilgi içeren dosyaları yüklemeyin.
        </p>

        <Link className="back-button" href="/">CodeShareLab&apos;e dön</Link>
      </article>
    </main>
  );
}
