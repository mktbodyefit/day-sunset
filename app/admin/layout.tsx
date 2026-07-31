import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin · Body&Fit Day Sunset",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-svh bg-sand text-ink antialiased">{children}</div>
  );
}
