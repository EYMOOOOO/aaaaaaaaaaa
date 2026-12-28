"use client";
import Header from "../components/Header";
import Toolbar from "../components/Toolbar";
import Editor from "../components/Editor";
import Footer from "../components/Footer";
import { BASLANGIC_KODU, dilBul } from "../lib/diller";
import { supabase } from "../lib/supabase";
import { useCallback, useEffect, useRef, useState } from "react";

export default function Home() {
  const [kod, setKod] = useState(BASLANGIC_KODU);
  const [dilId, setDilId] = useState("javascript");
  const [paylasimKodu, setPaylasimKodu] = useState("");
  const [odaRolu, setOdaRolu] = useState("");
  const [odaMesaji, setOdaMesaji] = useState("");
  const kanalRef = useRef(null);
  const durumRef = useRef({ kod, dilId });
  const seciliDil = dilBul(dilId);

  useEffect(() => {
    durumRef.current = { kod, dilId };
  }, [kod, dilId]);

  const kanalMesajiGonder = useCallback((event, payload) => {
    const kanal = kanalRef.current;
    if (!kanal) return;

    kanal.send({
      type: "broadcast",
      event,
      payload,
    }).then((result) => {
      if (result !== "ok") {
        setOdaMesaji("Odaya güncelleme gönderilemedi. Bağlantınızı kontrol edin.");
      }
    }).catch((error) => {
      console.error("Oda mesajı gönderilemedi:", error);
      setOdaMesaji("Odaya güncelleme gönderilemedi. Bağlantınızı kontrol edin.");
    });
  }, []);

  useEffect(() => {
    if (!paylasimKodu || !odaRolu || !supabase) return undefined;

    const senderId = crypto.randomUUID();
    const kanal = supabase.channel(`codeshare-${paylasimKodu}`, {
      config: { broadcast: { self: false } },
    });
    let odaZamanAsimi;
    kanalRef.current = kanal;

    kanal
      .on("broadcast", { event: "state-request" }, () => {
        if (odaRolu === "host") {
          kanalMesajiGonder("room-state", {
            ...durumRef.current,
            senderId,
          });
        }
      })
      .on("broadcast", { event: "room-state" }, ({ payload }) => {
        if (!payload || payload.senderId === senderId) return;
        window.clearTimeout(odaZamanAsimi);
        if (typeof payload.kod === "string") setKod(payload.kod);
        if (typeof payload.dilId === "string") setDilId(payload.dilId);
        setOdaMesaji("Odaya bağlandınız; kod eşitleniyor.");
      })
      .on("broadcast", { event: "editor-update" }, ({ payload }) => {
        if (!payload || payload.senderId === senderId) return;
        if (typeof payload.kod === "string") setKod(payload.kod);
        if (typeof payload.dilId === "string") setDilId(payload.dilId);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setOdaMesaji("Odaya bağlandı.");
          if (odaRolu === "host") {
            kanalMesajiGonder("room-state", {
              ...durumRef.current,
              senderId,
            });
          } else {
            kanalMesajiGonder("state-request", { senderId });
            odaZamanAsimi = window.setTimeout(() => {
              setOdaMesaji("Bu kodla açık bir paylaşım odası bulunamadı.");
            }, 8000);
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setOdaMesaji("Odaya bağlanılamadı. Supabase ayarlarını kontrol edin.");
        }
      });

    return () => {
      window.clearTimeout(odaZamanAsimi);
      if (kanalRef.current === kanal) kanalRef.current = null;
      supabase.removeChannel(kanal);
    };
  }, [odaRolu, paylasimKodu, kanalMesajiGonder]);

  function odaOlustur(kod) {
    if (!supabase) {
      setOdaMesaji("Önce Supabase bağlantı ayarlarını yapmanız gerekiyor.");
      return;
    }

    setKod(BASLANGIC_KODU);
    setDilId("javascript");
    durumRef.current = { kod: BASLANGIC_KODU, dilId: "javascript" };
    setOdaMesaji("Paylaşım odası oluşturuluyor...");
    setOdaRolu("host");
    setPaylasimKodu(kod);
  }

  function odayaKatil(kod) {
    if (!supabase) {
      setOdaMesaji("Önce Supabase bağlantı ayarlarını yapmanız gerekiyor.");
      return;
    }

    const temizKod = kod.trim().toUpperCase();
    if (!/^[A-Z]{6}$/.test(temizKod)) {
      setOdaMesaji("Lütfen 6 harfli geçerli bir kod girin.");
      return;
    }

    setOdaRolu("guest");
    setPaylasimKodu(temizKod);
    setOdaMesaji("Paylaşım odası aranıyor...");
  }

  function kodDegistir(yeniKod) {
    setKod(yeniKod);
    durumRef.current = { ...durumRef.current, kod: yeniKod };
    kanalMesajiGonder("editor-update", {
      ...durumRef.current,
      senderId: "local",
    });
  }

  function dilDegistir(yeniDilId) {
    setDilId(yeniDilId);
    durumRef.current = { ...durumRef.current, dilId: yeniDilId };
    kanalMesajiGonder("editor-update", {
      ...durumRef.current,
      senderId: "local",
    });
  }

  return (
    <main className="app">
      <Header onKodOlustur={odaOlustur} />
      <Toolbar
        kod={kod}
        seciliDilId={dilId}
        paylasimKodu={paylasimKodu}
        odaMesaji={odaMesaji}
        onKodaKatil={odayaKatil}
        onDilDegistir={dilDegistir}
        onKodDegistir={kodDegistir}
      />
      <Editor
        kod={kod}
        onKodDegistir={kodDegistir}
        dosyaAdi={seciliDil.dosya}
      />
      <Footer />
    </main>
  );
}