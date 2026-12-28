"use client";
import Header from "../components/Header";
import Toolbar from "../components/Toolbar";
import Editor from "../components/Editor";
import Footer from "../components/Footer";
import { BASLANGIC_KODU, dilBul } from "../lib/diller";
import { useState } from "react";

export default function Home() {
  const [kod, setKod] = useState(BASLANGIC_KODU);
  const [dilId, setDilId] = useState("javascript");
  const [paylasimKodu, setPaylasimKodu] = useState("");
  const seciliDil = dilBul(dilId);

  return (
    <main className="app">
      <Header
        onKodOlustur={setPaylasimKodu}
      />
      <Toolbar
        kod={kod}
        seciliDilId={dilId}
        paylasimKodu={paylasimKodu}
        onPaylasimKoduDegistir={setPaylasimKodu}
        onDilDegistir={setDilId}
        onKodDegistir={setKod}
      />
      <Editor
        kod={kod}
        onKodDegistir={setKod}
        dosyaAdi={seciliDil.dosya}
      />
      <Footer />
    </main>
  );
}