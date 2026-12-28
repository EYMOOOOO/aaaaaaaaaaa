import Link from "next/link";
import Header from "../../components/Header";

export default function Hakkımızda() {

  return (
    <main>
      <Header />
      <section className="about-page">
        <h1>Hakkımızda</h1>
        <p>Bu sayfa ve web projesi açık atölye eğitim kurumunda osman hoca tarafından eğitilen öğrencilerin çalışmasıdır.</p>
        <Link className="back-button" href="/">
          Ana Sayfaya Dön
        </Link>
      </section>
    </main>
  );
}