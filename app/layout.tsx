import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { getSession } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";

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
          <Link href="/feed" className="logo">
            PassIt
          </Link>
          <nav>
            <Link href="/">Browse</Link>
            {user ? (
              <>
                <Link href="/my-listings">My Listings</Link>
                <SignOutButton />
              </>
            ) : (
              <Link href="/login">Sign in</Link>
            )}
          </nav>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
