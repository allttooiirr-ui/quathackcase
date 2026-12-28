import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MK Family — меню и заказ",
  description: "Единое меню ресторанов MK Family. Найдите блюда, сравните цены и соберите заказ.",
  applicationName: "MK Family"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
