import type { Metadata } from "next"

// The admin is private: never indexed (robots.ts also disallows /admin).
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
}

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return children
}
