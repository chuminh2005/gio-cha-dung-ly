import type { Metadata } from "next";
import { Be_Vietnam_Pro, Lora } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

const lora = Lora({
  subsets: ["vietnamese", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-lora",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://gio-cha-dung-ly.vercel.app"),
  title: "Giò Chả Dũng Lý — Giò Bò, Giò Lợn, Giò Thủ, Chả Mọc Tươi Sạch Mỗi Ngày",
  description:
    "Giò Chả Dũng Lý chuyên giò bò, giò lợn (giò lụa), giò thủ, chả mọc các loại bán theo cân. Làm mới mỗi sáng, không hàn the, đóng gói sạch sẽ — Giao hàng tận nơi & Giao tỉnh toàn quốc. Hotline: 039983677.",
  openGraph: {
    title: "Giò Chả Dũng Lý — Giò Chả Gia Truyền Tươi Sạch",
    description:
      "Đặt hàng giò bò, giò lợn, giò thủ, chả mọc các loại bán theo cân. Giao tận nơi & hút chân không giao tỉnh.",
    images: ["/api/media/hero-gio-cha.jpg"],
    locale: "vi_VN",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${lora.variable}`}>
      <body className="min-h-screen bg-[#faf9f6] text-[#181a18] antialiased">
        {children}
      </body>
    </html>
  );
}
