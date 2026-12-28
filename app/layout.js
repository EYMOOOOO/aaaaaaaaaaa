import "./globals.css";

export const metadata = {
  title: "CodeShareLab",
  description: "Çevrim içi kod paylaşım platformu",
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
