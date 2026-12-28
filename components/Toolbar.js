"use client";
import { DILLER } from "../lib/diller";
import { useState } from "react";

export default function Toolbar({
    kod,
    seciliDilId,
    paylasimKodu,
    onPaylasimKoduDegistir,
    onDilDegistir,
    onKodDegistir,
}) {
    const [girilenKod, setGirilenKod] = useState("");
    const [kodMesaji, setKodMesaji] = useState("");

    function rastgeleKodOlustur() {
        const harfler = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        let kod = "";

        if (typeof crypto !== "undefined" && crypto.getRandomValues) {
            const rastgeleSayilar = new Uint32Array(6);
            crypto.getRandomValues(rastgeleSayilar);
            for (const sayi of rastgeleSayilar) {
                kod += harfler[sayi % harfler.length];
            }
        } else {
            for (let i = 0; i < 6; i += 1) {
                kod += harfler[Math.floor(Math.random() * harfler.length)];
            }
        }

        return kod;
    }

    async function kodukopyala(){
        const yeniKod = rastgeleKodOlustur();
        onPaylasimKoduDegistir(yeniKod);
        setKodMesaji("");

        try {
            await navigator.clipboard.writeText(kod);
            alert("Kod başarıyla kopyalandı!");
        } catch (error) {
            console.error("Kopyalama başarısız oldu:", error);
            setKodMesaji("Kod oluşturuldu ancak panoya kopyalanamadı.");
        }

    }

    function kodaKatil() {
        if (!paylasimKodu) {
            setKodMesaji("Önce Kopyala butonuna basarak bir kod oluştur.");
            return;
        }

        if (girilenKod.trim().toUpperCase() === paylasimKodu) {
            setKodMesaji("Kod doğru! Koda katılındı.");
        } else {
            setKodMesaji("Kod eşleşmedi. Tekrar deneyin.");
        }
    }

    function kodutemizle(){
        const codeEditor = document.getElementById("code-editor");
        const confirmation = window.confirm("Kodu temizlemek istediğinizden emin misiniz?");
        if (!confirmation) {
            return;
        }
        onKodDegistir("");
        alert("Kod temizlendi!");
    }

    return (
        <div className="toolbar">
            <div className="toolbar-left">
                <label htmlFor="language">
                    Programlama Dili:
                </label>
                <select
                    id="language"
                    value={seciliDilId}
                    onChange={(event) => onDilDegistir(event.target.value)}
                >
                    {DILLER.map((dil) => (
                        <option key={dil.id} value={dil.id}>
                            {dil.ad}
                        </option>
                    ))}
                </select>
            </div>
            <div className="toolbar-right">
                <button className="tool-button" onClick={kodukopyala}>
                    Kopyala
                </button>
                <button type="button" className="tool-button" onClick={kodutemizle}>
                    Temizle
                </button>
            </div>
            <div className="share-code-panel">
                {paylasimKodu && (
                    <div className="generated-code">
                        <span>Paylaşım kodu</span>
                        <strong>{paylasimKodu}</strong>
                    </div>
                )}
                <div className="join-code">
                    <label htmlFor="join-code-input">Kodu gir:</label>
                    <input
                        id="join-code-input"
                        className="join-code-input"
                        value={girilenKod}
                        onChange={(event) =>
                            setGirilenKod(event.target.value.toUpperCase().slice(0, 6))
                        }
                        placeholder="ABCDEF"
                        maxLength={6}
                    />
                    <button type="button" className="tool-button" onClick={kodaKatil}>
                        Katıl
                    </button>
                </div>
                {kodMesaji && <div className="code-message">{kodMesaji}</div>}
            </div>
        </div>
    )
}