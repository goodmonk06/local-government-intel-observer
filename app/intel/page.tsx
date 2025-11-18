import { prisma } from '@/lib/prisma'
import { IntelType } from '@prisma/client'

interface SearchParams {
  type?: string
  prefecture?: string
  startDate?: string
  endDate?: string
}

export default async function IntelPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  // フィルター条件を構築
  const where: any = {}

  if (searchParams.type && searchParams.type !== 'all') {
    where.type = searchParams.type as IntelType
  }

  if (searchParams.startDate || searchParams.endDate) {
    where.publishedAt = {}
    if (searchParams.startDate) {
      where.publishedAt.gte = new Date(searchParams.startDate)
    }
    if (searchParams.endDate) {
      where.publishedAt.lte = new Date(searchParams.endDate)
    }
  }

  // IntelItemsを取得
  const intelItems = await prisma.intelItem.findMany({
    where,
    include: {
      rawPage: {
        include: {
          source: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: 100,
  })

  // 都道府県でフィルタ（クライアント側）
  const filteredItems = searchParams.prefecture
    ? intelItems.filter(
        (item) => item.rawPage.source.prefecture === searchParams.prefecture
      )
    : intelItems

  // 統計情報
  const stats = {
    total: filteredItems.length,
    tender: filteredItems.filter((i) => i.type === 'tender').length,
    subsidy: filteredItems.filter((i) => i.type === 'subsidy').length,
    news: filteredItems.filter((i) => i.type === 'news').length,
  }

  // 都道府県のリスト
  const prefectures = Array.from(
    new Set(intelItems.map((item) => item.rawPage.source.prefecture))
  ).sort()

  return (
    <div>
      <div className="stats">
        <div className="stat-card">
          <div className="number">{stats.total}</div>
          <div className="label">全体</div>
        </div>
        <div className="stat-card">
          <div className="number" style={{ color: '#e74c3c' }}>
            {stats.tender}
          </div>
          <div className="label">入札</div>
        </div>
        <div className="stat-card">
          <div className="number" style={{ color: '#27ae60' }}>
            {stats.subsidy}
          </div>
          <div className="label">補助金</div>
        </div>
        <div className="stat-card">
          <div className="number" style={{ color: '#f39c12' }}>
            {stats.news}
          </div>
          <div className="label">ニュース</div>
        </div>
      </div>

      <div className="card">
        <h2>🔍 フィルター</h2>
        <form className="filters" method="get">
          <div className="filter-group">
            <label>種別</label>
            <select name="type" defaultValue={searchParams.type || 'all'}>
              <option value="all">すべて</option>
              <option value="tender">入札</option>
              <option value="subsidy">補助金</option>
              <option value="news">ニュース</option>
            </select>
          </div>

          <div className="filter-group">
            <label>都道府県</label>
            <select name="prefecture" defaultValue={searchParams.prefecture || ''}>
              <option value="">すべて</option>
              {prefectures.map((pref) => (
                <option key={pref} value={pref}>
                  {pref}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>開始日</label>
            <input
              type="date"
              name="startDate"
              defaultValue={searchParams.startDate || ''}
            />
          </div>

          <div className="filter-group">
            <label>終了日</label>
            <input
              type="date"
              name="endDate"
              defaultValue={searchParams.endDate || ''}
            />
          </div>

          <div className="filter-group">
            <label>&nbsp;</label>
            <button
              type="submit"
              style={{
                padding: '0.5rem 1.5rem',
                background: '#3498db',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '1rem',
              }}
            >
              検索
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2>📋 情報一覧 ({filteredItems.length}件)</h2>

        {filteredItems.length === 0 ? (
          <div className="empty">
            <p>該当する情報がありません</p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <div key={item.id} className={`intel-item ${item.type}`}>
              <div style={{ marginBottom: '0.5rem' }}>
                <span className={`type-badge ${item.type}`}>
                  {item.type === 'tender' && '入札'}
                  {item.type === 'subsidy' && '補助金'}
                  {item.type === 'news' && 'ニュース'}
                </span>
              </div>

              <h3>{item.title}</h3>

              <div className="meta">
                <span>🏛️ {item.rawPage.source.name}</span>
                <span>📍 {item.rawPage.source.prefecture}</span>
                {item.publishedAt && (
                  <span>
                    📅 {new Date(item.publishedAt).toLocaleDateString('ja-JP')}
                  </span>
                )}
                {item.score && <span>⭐ スコア: {item.score.toFixed(1)}</span>}
              </div>

              <p style={{ marginTop: '0.5rem', color: '#555' }}>
                {item.body.substring(0, 200)}
                {item.body.length > 200 && '...'}
              </p>

              {Array.isArray(item.tags) && (item.tags as string[]).length > 0 && (
                <div className="tags">
                  {(item.tags as string[]).map((tag, idx) => (
                    <span key={idx} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-block',
                  marginTop: '0.5rem',
                  color: '#3498db',
                  textDecoration: 'none',
                }}
              >
                詳細を見る →
              </a>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
