import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '自治体情報ウォッチャー',
  description: '岐阜・愛知の自治体情報を監視し、ビジネスチャンスを逃さない',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body>
        <nav className="navbar">
          <div className="container">
            <h1 className="logo">🏛️ 自治体情報ウォッチャー</h1>
            <div className="nav-links">
              <a href="/intel">情報一覧</a>
              <a href="/sources">監視サイト</a>
            </div>
          </div>
        </nav>
        <main className="main-content">{children}</main>
      </body>
    </html>
  )
}
