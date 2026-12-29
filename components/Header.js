"use client";
import Link from "next/link";

export default function Header({
    kullanici,
    googleKullaniciMi,
    onGoogleIleGir,
    onCikisYap,
    onCekmeceAc,
    showDrawer = true,
}) {
    return (
        <header className="header">
            <div className="logo">
                <span className="logo-icon">{"</>"}</span>
                <h1>CodeShareLab</h1>
            </div>
            <nav className="header-actions">
                {googleKullaniciMi ? (
                    <>
                        <span className="user-name">
                            {kullanici?.user_metadata?.full_name || kullanici?.email}
                        </span>
                        <button className="share-button" type="button" onClick={onCikisYap}>
                            Çıkış
                        </button>
                    </>
                ) : (
                    <button className="share-button" type="button" onClick={onGoogleIleGir}>
                        Google ile Giriş
                    </button>
                )}
                {showDrawer && (
                    <button className="share-button" type="button" onClick={onCekmeceAc}>
                        Paylaşım çekmecesi
                    </button>
                )}
                <Link className="about-link" href="/hakkimizda">
                    Hakkımızda
                </Link>
                <Link className="about-link" href="/gizlilik">
                    Gizlilik
                </Link>
            </nav>
        </header>
    )
}
