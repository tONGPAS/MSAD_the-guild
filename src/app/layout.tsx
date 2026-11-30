import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "The Guild", template: "%s | The Guild" },
  description: "Peer code review for the CPE Department, CIT-U",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/*Apply the saved light/dark choice before first paint, so the page never flashes the other theme*/}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("guild-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
