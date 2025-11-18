import { prisma } from '@/lib/prisma'

export default async function SourcesPage() {
  // SourceSitesを取得
  const sources = await prisma.sourceSite.findMany({
    include: {
      _count: {
        select: {
          rawPages: true,
        },
      },
    },
    orderBy: [{ prefecture: 'asc' }, { name: 'asc' }],
  })

  // 都道府県別にグループ化
  const groupedSources = sources.reduce((acc, source) => {
    if (!acc[source.prefecture]) {
      acc[source.prefecture] = []
    }
    acc[source.prefecture].push(source)
    return acc
  }, {} as Record<string, typeof sources>)

  // 統計
  const stats = {
    total: sources.length,
    active: sources.filter((s) => s.isActive).length,
    inactive: sources.filter((s) => !s.isActive).length,
    totalPages: sources.reduce((sum, s) => sum + s._count.rawPages, 0),
  }

  return (
    <div>
      <div className="stats">
        <div className="stat-card">
          <div className="number">{stats.total}</div>
          <div className="label">監視サイト数</div>
        </div>
        <div className="stat-card">
          <div className="number" style={{ color: '#27ae60' }}>
            {stats.active}
          </div>
          <div className="label">稼働中</div>
        </div>
        <div className="stat-card">
          <div className="number" style={{ color: '#e74c3c' }}>
            {stats.inactive}
          </div>
          <div className="label">停止中</div>
        </div>
        <div className="stat-card">
          <div className="number" style={{ color: '#3498db' }}>
            {stats.totalPages}
          </div>
          <div className="label">取得ページ数</div>
        </div>
      </div>

      {Object.entries(groupedSources).map(([prefecture, prefSources]) => (
        <div key={prefecture} className="card">
          <h2>📍 {prefecture} ({prefSources.length}サイト)</h2>

          {prefSources.map((source) => (
            <div key={source.id} className="source-item">
              <div>
                <h3>{source.name}</h3>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="url"
                >
                  {source.url}
                </a>
                <div style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
                  <span
                    className={`type-badge ${source.type}`}
                    style={{ marginRight: '0.5rem' }}
                  >
                    {source.type === 'tender' && '入札'}
                    {source.type === 'subsidy' && '補助金'}
                    {source.type === 'regulation' && '条例・規制'}
                    {source.type === 'news' && 'お知らせ'}
                  </span>
                  <span style={{ color: '#666' }}>
                    取得ページ: {source._count.rawPages}件
                  </span>
                </div>
              </div>

              <span
                className={`status-badge ${source.isActive ? 'active' : 'inactive'}`}
              >
                {source.isActive ? '稼働中' : '停止中'}
              </span>
            </div>
          ))}
        </div>
      ))}

      {sources.length === 0 && (
        <div className="card">
          <div className="empty">
            <p>監視サイトが登録されていません</p>
            <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#999' }}>
              <code>npm run tsx src/scripts/seed-sources.ts</code>{' '}
              でサンプルデータを登録できます
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
