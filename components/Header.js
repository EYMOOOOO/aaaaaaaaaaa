"use client";
import Link from "next/link";

export default function Header({ onKodOlustur }){
    function rastgeleKodOlustur() {
        const harfler = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        let yeniKod = "";

        if (typeof crypto !== "undefined" && crypto.getRandomValues) {
            const rastgeleSayilar = new Uint32Array(6);
            crypto.getRandomValues(rastgeleSayilar);
            for (const sayi of rastgeleSayilar) {
                yeniKod += harfler[sayi % harfler.length];
            }
        } else {
            for (let i = 0; i < 6; i += 1) {
                yeniKod += harfler[Math.floor(Math.random() * harfler.length)];
            }
        }

        return yeniKod;
    }

    function paylas(){
        onKodOlustur(rastgeleKodOlustur());
    }

    return(
        <header className="header">
            <div className="logo">
                <span className="logo-icon">{"</>"}</span>
                <h1>CodeShareLab</h1>
            </div>
            <nav className="header-actions">
                <button className="share-button" onClick={paylas}>
                    Kodu Paylaş
                </button>
                <Link className="about-link" href="/hakkimizda">
                    Hakkımızda
                </Link>
            </nav>
        </header>
    )
}
