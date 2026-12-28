"use client";
import { DILLER } from "../lib/diller";
import { useState } from "react";

export default function Toolbar({
    seciliDilId,
    paylasimKodu,
    odaMesaji,
    onKodaKatil,
    onDilDegistir,
    onKodDegistir,
}) {
    const [girilenKod, setGirilenKod] = useState("");

    async function kodukopyala(){
        try {
            const kod = document.getElementById("code-editor")?.value;
            await navigator.clipboard.writeText(kod ?? "");
            alert("Kod başarıyla kopyalandı!");
        } catch (error) {
            console.error("Kopyalama başarısız oldu:", error);
            alert("Kod panoya kopyalanamadı.");
        }

    }

    function kodaKatil() {
        onKodaKatil(girilenKod);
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
                <button type="button" className="tool-button" onClick={kodukopyala}>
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
                {odaMesaji && <div className="code-message" role="status">{odaMesaji}</div>}
            </div>
        </div>
    )
}