import Link from 'next/link'

export default function Home() {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
        🏛️ 自治体情報ウォッチャー
      </h1>
      <p style={{ fontSize: '1.2rem', color: '#666', marginBottom: '2rem' }}>
        岐阜・愛知の自治体情報を監視し、ビジネスチャンスを逃さない
      </p>

      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <Link
          href="/intel"
          style={{
            display: 'inline-block',
            padding: '1rem 2rem',
            background: '#3498db',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '4px',
            fontWeight: '500',
          }}
        >
          情報一覧を見る
        </Link>
        <Link
          href="/sources"
          style={{
            display: 'inline-block',
            padding: '1rem 2rem',
            background: '#27ae60',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '4px',
            fontWeight: '500',
          }}
        >
          監視サイト一覧
        </Link>
      </div>

      <div style={{ marginTop: '3rem', textAlign: 'left' }}>
        <h2 style={{ marginBottom: '1rem' }}>✨ 主な機能</h2>
        <ul style={{ lineHeight: '2', color: '#555' }}>
          <li>📥 自治体サイトから入札・補助金情報を自動収集</li>
          <li>🔍 カテゴリ・地域・期間でフィルタリング</li>
          <li>🏷️ 自動タグ付けで情報を整理</li>
          <li>📊 ビジネス機会度スコア（将来実装予定）</li>
        </ul>
      </div>
    </div>
  )
}
