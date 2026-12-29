"use client";
import { DILLER } from "../lib/diller";

export default function Toolbar({
    seciliDilId,
    onDilDegistir,
    onKodDegistir,
}) {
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

    function kodutemizle(){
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
        </div>
    )
}