"use client";
import Header from "../components/Header";
import Toolbar from "../components/Toolbar";
import Editor from "../components/Editor";
import Footer from "../components/Footer";
import AdminPanel from "../components/AdminPanel";
import { BASLANGIC_KODU, dilBul } from "../lib/diller";
import { supabase } from "../lib/supabase";
import { useCallback, useEffect, useRef, useState } from "react";

export default function Home() {
  const [kod, setKod] = useState(BASLANGIC_KODU);
  const [dilId, setDilId] = useState("javascript");
  const [paylasimKodu, setPaylasimKodu] = useState("");
  const [girilenOdaKodu, setGirilenOdaKodu] = useState("");
  const [odaRolu, setOdaRolu] = useState("");
  const [odaMesaji, setOdaMesaji] = useState("");
  const [kullanici, setKullanici] = useState(null);
  const [sinirsizKullanici, setSinirsizKullanici] = useState(false);
  const [adminKullanici, setAdminKullanici] = useState(false);
  const [hesapEngelli, setHesapEngelli] = useState(false);
  const [cekmeceAcik, setCekmeceAcik] = useState(false);
  const [adminPanelAcik, setAdminPanelAcik] = useState(false);
  const [kayitlar, setKayitlar] = useState([]);
  const [cekmeceMesaji, setCekmeceMesaji] = useState("");
  const kanalRef = useRef(null);
  const durumRef = useRef({ kod, dilId });
  const seciliDil = dilBul(dilId);

  const googleKullaniciMi = kullanici
    && (kullanici.app_metadata?.provider === "google"
      || kullanici.app_metadata?.providers?.includes("google")
      || kullanici.identities?.some((kimlik) => kimlik.provider === "google"));

  useEffect(() => {
    durumRef.current = { kod, dilId };
  }, [kod, dilId]);

  useEffect(() => {
    if (!supabase) return undefined;

    let aktif = true;
    let sessionVersion = 0;
    let sessionTimer;

    async function oturumuUygula(session) {
      const currentVersion = ++sessionVersion;
      const user = session?.user ?? null;
      setKullanici(user);

      const googleHesabi = user
        && (user.app_metadata?.provider === "google"
          || user.app_metadata?.providers?.includes("google")
          || user.identities?.some((kimlik) => kimlik.provider === "google"));
      if (!googleHesabi) {
        setKayitlar([]);
        setSinirsizKullanici(false);
        setAdminKullanici(false);
        setHesapEngelli(false);
        return;
      }

      const [unlimitedResult, adminResult, bannedResult] = await Promise.all([
        supabase.rpc("current_user_has_unlimited_saves"),
        supabase.rpc("current_user_is_admin"),
        supabase.rpc("current_user_is_app_banned"),
      ]);

      if (!aktif || currentVersion !== sessionVersion) return;
      if (unlimitedResult.error) {
        console.error("Kullanıcı kayıt yetkisi alınamadı:", unlimitedResult.error);
        setCekmeceMesaji("Kayıt yetkisi alınamadı. Veritabanı migration'larını kontrol edin.");
        setSinirsizKullanici(false);
      } else {
        setSinirsizKullanici(unlimitedResult.data === true);
      }
      if (adminResult.error) {
        console.error("Admin yetkisi alınamadı:", adminResult.error);
        setAdminKullanici(false);
      } else {
        setAdminKullanici(adminResult.data === true);
      }
      if (bannedResult.error) {
        console.error("Erişim durumu alınamadı:", bannedResult.error);
        setCekmeceMesaji("Erişim durumu alınamadı. Admin migration'ını kontrol edin.");
        setHesapEngelli(false);
        return;
      }
      const engelli = bannedResult.data === true;
      setHesapEngelli(engelli);
      if (engelli) {
        setKayitlar([]);
        return;
      }

      const { data: items, error: itemsError } = await supabase
        .from("saved_items")
        .select("id, kind, title, code, language, file_path, share_code, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (!aktif || currentVersion !== sessionVersion) return;
      if (itemsError) {
        console.error("Kayıtlar yüklenemedi:", itemsError);
        setCekmeceMesaji("Kayıtlar yüklenemedi.");
        return;
      }
      setKayitlar(items ?? []);
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Oturum alınamadı:", error);
        setCekmeceMesaji("Oturum bilgisi alınamadı.");
        return;
      }
      void oturumuUygula(data.session);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      window.clearTimeout(sessionTimer);
      sessionTimer = window.setTimeout(() => {
        void oturumuUygula(session);
      }, 0);
    });

    return () => {
      aktif = false;
      window.clearTimeout(sessionTimer);
      data.subscription.unsubscribe();
    };
  }, []);

  const kayitlariYukle = useCallback(async () => {
    if (!supabase || !googleKullaniciMi) {
      return;
    }

    const { data, error } = await supabase
      .from("saved_items")
      .select("id, kind, title, code, language, file_path, share_code, created_at")
      .eq("user_id", kullanici.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Kayıtlar yüklenemedi:", error);
      setCekmeceMesaji("Kayıtlar yüklenemedi.");
      return;
    }
    setKayitlar(data ?? []);
  }, [googleKullaniciMi, kullanici]);

  async function googleIleGir() {
    if (!supabase) {
      setCekmeceMesaji("Önce Supabase bağlantı ayarlarını yapmanız gerekiyor.");
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) {
      console.error("Google giriş hatası:", error);
      setCekmeceMesaji("Google ile giriş yapılamadı.");
    }
  }

  async function cikisYap() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Çıkış yapılamadı:", error);
      setCekmeceMesaji("Çıkış yapılamadı.");
      return;
    }
    setKullanici(null);
    setKayitlar([]);
    setSinirsizKullanici(false);
    setAdminKullanici(false);
    setHesapEngelli(false);
  }

  async function koduKaydet() {
    if (!supabase || !googleKullaniciMi) {
      setCekmeceMesaji("Kod kaydetmek için Google ile giriş yapmalısınız.");
      return;
    }

    setCekmeceMesaji("Kod kaydediliyor...");
    const { error } = await supabase
      .from("saved_items")
      .insert({
        user_id: kullanici.id,
        kind: "code",
        title: `Kod - ${seciliDil.ad}`,
        code: kod,
        language: dilId,
      });

    if (error) {
      console.error("Kod kaydedilemedi:", error);
      setCekmeceMesaji(error.message.includes("saved_items_limit_reached")
        ? "15 kayıtlık ücretsiz hakkınız doldu."
        : "Kod kaydedilemedi.");
      return;
    }

    setCekmeceMesaji("Kod kaydedildi.");
    await kayitlariYukle();
  }

  async function paylasimKodunuKaydet() {
    if (!supabase || !googleKullaniciMi || !paylasimKodu) {
      setCekmeceMesaji("Önce Google ile giriş yapıp bir paylaşım odası oluşturun.");
      return;
    }

    setCekmeceMesaji("Paylaşım kodu ve kod kaydediliyor...");
    const { error } = await supabase.from("saved_items").insert({
      user_id: kullanici.id,
      kind: "code",
      title: `Paylaşım odası - ${paylasimKodu}`,
      code: durumRef.current.kod,
      language: durumRef.current.dilId,
      share_code: paylasimKodu,
    });

    if (error) {
      console.error("Paylaşım kodu kaydedilemedi:", error);
      if (error.message.includes("saved_room_limit_reached")) {
        setCekmeceMesaji("Paylaşım odası kayıt hakkınız doldu. Sınırsız hesaplar sınırsız oda kaydedebilir.");
      } else if (error.message.includes("saved_items_limit_reached")) {
        setCekmeceMesaji("15 kayıtlık hakkınız doldu.");
      } else {
        setCekmeceMesaji("Paylaşım kodu kaydedilemedi.");
      }
      return;
    }

    setCekmeceMesaji("Paylaşım kodu ve kod birlikte kaydedildi.");
    await kayitlariYukle();
  }

  async function zipYukle(dosya) {
    if (!supabase || !googleKullaniciMi) {
      setCekmeceMesaji("ZIP paylaşmak için Google ile giriş yapmalısınız.");
      return;
    }
    if (!dosya.name.toLowerCase().endsWith(".zip")) {
      setCekmeceMesaji("Yalnızca .zip dosyaları yükleyebilirsiniz.");
      return;
    }
    if (!sinirsizKullanici && dosya.size > 1024 ** 3) {
      setCekmeceMesaji("ZIP dosyası 1 GB sınırını aşamaz.");
      return;
    }

    const dosyaYolu = `${kullanici.id}/${crypto.randomUUID()}/${dosya.name.replace(/[^\w.-]/g, "_")}`;
    setCekmeceMesaji("ZIP yükleniyor...");
    const { error: yuklemeHatasi } = await supabase.storage
      .from("shared-zips")
      .upload(dosyaYolu, dosya, {
        contentType: "application/zip",
        upsert: false,
      });

    if (yuklemeHatasi) {
      console.error("ZIP yüklenemedi:", yuklemeHatasi);
      setCekmeceMesaji("ZIP yüklenemedi.");
      return;
    }

    const { error: kayitHatasi } = await supabase.from("saved_items").insert({
      user_id: kullanici.id,
      kind: "zip",
      title: dosya.name,
      file_path: dosyaYolu,
    });

    if (kayitHatasi) {
      const { error: silmeHatasi } = await supabase.storage.from("shared-zips").remove([dosyaYolu]);
      if (silmeHatasi) console.error("Yüklenmiş ZIP temizlenemedi:", silmeHatasi);
      console.error("ZIP kaydı oluşturulamadı:", kayitHatasi);
      setCekmeceMesaji(kayitHatasi.message.includes("saved_items_limit_reached")
        ? "15 kayıtlık ücretsiz hakkınız doldu."
        : "ZIP kaydı oluşturulamadı.");
      return;
    }

    setCekmeceMesaji("ZIP yüklendi ve paylaşılmaya hazır.");
    await kayitlariYukle();
  }

  async function zipBaglantisiKopyala(dosyaYolu) {
    const { data, error } = await supabase.storage
      .from("shared-zips")
      .createSignedUrl(dosyaYolu, 60 * 60 * 24 * 7);
    if (error) {
      console.error("ZIP paylaşım bağlantısı oluşturulamadı:", error);
      setCekmeceMesaji("ZIP bağlantısı oluşturulamadı.");
      return;
    }

    try {
      await navigator.clipboard.writeText(data.signedUrl);
      setCekmeceMesaji("7 gün geçerli ZIP bağlantısı panoya kopyalandı.");
    } catch (clipboardError) {
      console.error("ZIP bağlantısı kopyalanamadı:", clipboardError);
      setCekmeceMesaji("Bağlantı kopyalanamadı. Tarayıcı izinlerini kontrol edin.");
    }
  }

  async function kaydiSil(kayit) {
    if (!window.confirm(`"${kayit.title}" kaydını silmek istiyor musunuz?`)) return;

    const { error } = await supabase.from("saved_items").delete().eq("id", kayit.id);
    if (error) {
      console.error("Kayıt silinemedi:", error);
      setCekmeceMesaji("Kayıt silinemedi.");
      return;
    }
    let zipTemizlemeHatasi = false;
    if (kayit.file_path) {
      const { error: dosyaHatasi } = await supabase.storage
        .from("shared-zips")
        .remove([kayit.file_path]);
      if (dosyaHatasi) {
        console.error("ZIP dosyası depolamadan silinemedi:", dosyaHatasi);
        zipTemizlemeHatasi = true;
      }
    }
    setCekmeceMesaji(zipTemizlemeHatasi
      ? "Kayıt silindi fakat ZIP dosyası depolamadan temizlenemedi."
      : "Kayıt silindi.");
    await kayitlariYukle();
  }

  function kaydiEditoraYukle(kayit) {
    setKod(kayit.code);
    setDilId(kayit.language);
    durumRef.current = { kod: kayit.code, dilId: kayit.language };
    setCekmeceAcik(false);
  }

  function kaydedilmisOdayiAc(kayit) {
    setKod(kayit.code);
    setDilId(kayit.language);
    durumRef.current = { kod: kayit.code, dilId: kayit.language };
    setOdaRolu("host");
    setPaylasimKodu(kayit.share_code);
    setOdaMesaji("Kaydedilmiş paylaşım odası açılıyor...");
    setCekmeceAcik(false);
  }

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

    setOdaMesaji("Paylaşım odası oluşturuluyor...");
    setOdaRolu("host");
    setPaylasimKodu(kod);
  }

  async function odaKodunuKopyala() {
    try {
      await navigator.clipboard.writeText(paylasimKodu);
      setOdaMesaji("Oda kodu panoya kopyalandı.");
    } catch (error) {
      console.error("Oda kodu kopyalanamadı:", error);
      setOdaMesaji("Oda kodu kopyalanamadı.");
    }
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

  if (hesapEngelli) {
    return (
      <main className="app">
        <Header
          kullanici={kullanici}
          googleKullaniciMi={googleKullaniciMi}
          onGoogleIleGir={googleIleGir}
          onCikisYap={cikisYap}
          showDrawer={false}
        />
        <section className="blocked-page">
          <h1>Uygulamaya erişiminiz engellendi</h1>
          <p>Bu hesap için uygulama erişimi kapatılmış. Destek için site yöneticisiyle iletişime geçin.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="app">
      <Header
        kullanici={kullanici}
        googleKullaniciMi={googleKullaniciMi}
        onGoogleIleGir={googleIleGir}
        onCikisYap={cikisYap}
        onCekmeceAc={() => setCekmeceAcik(true)}
      />
      <Toolbar
        seciliDilId={dilId}
        onDilDegistir={dilDegistir}
        onKodDegistir={kodDegistir}
      />
      {cekmeceAcik && (
        <div className="drawer-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCekmeceAcik(false);
        }}>
          <aside className="share-drawer" aria-label="Paylaşım ve kayıt çekmecesi">
            <div className="drawer-heading">
              <div>
                <h2>Paylaşım çekmecesi</h2>
                <p>{googleKullaniciMi
                  ? (sinirsizKullanici
                    ? "Sınırsız kayıt"
                    : `${kayitlar.filter((kayit) => !kayit.share_code).length}/15 kayıt · ${kayitlar.filter((kayit) => kayit.share_code).length}/1 oda kaydı`)
                  : "Google ile giriş yaparak kayıtları kullanın"}</p>
              </div>
              <button type="button" className="drawer-close" onClick={() => setCekmeceAcik(false)} aria-label="Çekmeceyi kapat">×</button>
            </div>
            <div className="drawer-content">
              <section className="drawer-section">
                <h3>Kod paylaşma</h3>
                <p>Mevcut editör kodunuzu canlı paylaşım odasında paylaşın.</p>
                <button type="button" className="tool-button" onClick={() => {
                  const harfler = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
                  const bytes = crypto.getRandomValues(new Uint8Array(6));
                  odaOlustur(Array.from(bytes, (byte) => harfler[byte % harfler.length]).join(""));
                }}>
                  Paylaşım odası oluştur
                </button>
                {paylasimKodu && (
                  <div className="drawer-share-code">
                    <p>Oda kodu: <strong>{paylasimKodu}</strong></p>
                    <button type="button" className="tool-button" onClick={odaKodunuKopyala}>
                      Kodu kopyala
                    </button>
                    {googleKullaniciMi && odaRolu === "host" && (
                      <button type="button" className="tool-button" onClick={paylasimKodunuKaydet}>
                        Oda + kodu kaydet
                      </button>
                    )}
                  </div>
                )}
                {odaMesaji && <p className="code-message" role="status">{odaMesaji}</p>}
                <div className="drawer-join">
                  <label htmlFor="drawer-join-code">Oda koduyla katıl</label>
                  <div>
                    <input
                      id="drawer-join-code"
                      className="join-code-input"
                      value={girilenOdaKodu}
                      onChange={(event) => setGirilenOdaKodu(event.target.value.toUpperCase().slice(0, 6))}
                      placeholder="ABCDEF"
                      maxLength={6}
                    />
                    <button type="button" className="tool-button" onClick={() => odayaKatil(girilenOdaKodu)}>
                      Katıl
                    </button>
                  </div>
                </div>
              </section>
              <section className="drawer-section">
                <h3>ZIP paylaşma</h3>
                <p>ZIP dosyası yükleyin; bağlantı 7 gün boyunca paylaşılabilir.</p>
                {googleKullaniciMi ? (
                  <>
                    <label className="zip-upload-button">
                      ZIP dosyası seç
                      <input
                        type="file"
                        accept=".zip,application/zip,application/x-zip-compressed"
                        onChange={(event) => {
                          const dosya = event.target.files?.[0];
                          if (dosya) zipYukle(dosya);
                          event.target.value = "";
                        }}
                      />
                    </label>
                    <span className="zip-limit">
                      {sinirsizKullanici ? "Dosya boyutu sınırı yok" : "En fazla 1 GB"}
                    </span>
                  </>
                ) : (
                  <p>ZIP paylaşmak için Google ile giriş yapın.</p>
                )}
              </section>
              <section className="drawer-section saved-section">
                <div className="saved-heading">
                  <h3>Kaydedilenler</h3>
                  {googleKullaniciMi && <button type="button" className="tool-button" onClick={koduKaydet}>Kodu kaydet</button>}
                </div>
                {googleKullaniciMi ? (
                  kayitlar.length ? (
                    <ul className="saved-list">
                      {kayitlar.map((kayit) => (
                        <li key={kayit.id} className="saved-item">
                          <div className="saved-item-info">
                            <span className="saved-kind">{kayit.kind === "zip" ? "ZIP" : "KOD"}</span>
                            <strong title={kayit.title}>{kayit.title}</strong>
                            {kayit.share_code && <small>Paylaşım kodu: {kayit.share_code}</small>}
                            <small>{new Date(kayit.created_at).toLocaleString("tr-TR")}</small>
                          </div>
                          <div className="saved-item-actions">
                            {kayit.kind === "zip" ? (
                              <button type="button" className="tool-button" onClick={() => zipBaglantisiKopyala(kayit.file_path)}>
                                Bağlantıyı kopyala
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="tool-button"
                                onClick={() => kayit.share_code
                                  ? kaydedilmisOdayiAc(kayit)
                                  : kaydiEditoraYukle(kayit)}
                              >
                                {kayit.share_code ? "Odayı aç" : "Editöre yükle"}
                              </button>
                            )}
                            <button type="button" className="tool-button delete-button" onClick={() => kaydiSil(kayit)}>
                              Sil
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : <p>Henüz kayıt yok.</p>
                ) : <p>Kayıtlı kodlarınızı ve ZIP dosyalarınızı görmek için giriş yapın.</p>}
              </section>
              {cekmeceMesaji && <p className="drawer-message" role="status">{cekmeceMesaji}</p>}
              {adminKullanici && (
                <section className="drawer-section">
                  <button
                    type="button"
                    className="tool-button"
                    aria-expanded={adminPanelAcik}
                    onClick={() => setAdminPanelAcik((acik) => !acik)}
                  >
                    {adminPanelAcik ? "Admin panelini kapat" : "Admin paneli"}
                  </button>
                </section>
              )}
              {adminKullanici && adminPanelAcik && (
                <AdminPanel currentUserId={kullanici.id} />
              )}
            </div>
          </aside>
        </div>
      )}
      <Editor
        kod={kod}
        onKodDegistir={kodDegistir}
        dosyaAdi={seciliDil.dosya}
      />
      <Footer />
    </main>
  );
}