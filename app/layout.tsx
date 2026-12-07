import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { getSession } from "@/lib/auth";
import HeaderNav from "@/components/header-nav";

export const metadata: Metadata = {
  title: "PassIt — borrow instead of buy",
  description:
    "Student rental & borrowing marketplace for UPM. List items you own, borrow items you only need once.",
};

// Required for phones to render the responsive layout at device width
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { user, profile } = await getSession();

  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/browse" className="logo">
            PassIt
          </Link>
          <HeaderNav
            signedIn={Boolean(user)}
            avatarUrl={profile?.avatar_url ?? null}
            name={profile?.full_name ?? null}
          />
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
