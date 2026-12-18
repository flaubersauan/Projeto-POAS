import type { Metadata } from "next";
import { Poppins, Sansation } from "next/font/google";
import "./globals.css";


const poppins = Poppins({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-family-poppins',
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
  fallback: ["Arial", "sans-serif"]
});

const sansation = Sansation({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-family-sansation',
  weight: ["300", "400", "700"],
  fallback: ["Arial", "sans-serif"]
});

export const metadata: Metadata = {
  title: "MovieScore",
  description: "Descubra, avalie e compartilhe filmes, séries e animes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${poppins.variable} ${sansation.variable} h-full antialiased`}
    >
      <body className="min-h-full min-w-screen flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}
