import { JSDOM } from 'jsdom'
import { IntelType } from '@prisma/client'

export interface ParsedIntel {
  type: IntelType
  title: string
  body: string
  publishedAt: Date | null
  url: string
  tags: string[]
}

export class HTMLParser {
  /**
   * HTMLから情報を抽出
   */
  parse(html: string, sourceUrl: string, sourceType: string): ParsedIntel[] {
    const dom = new JSDOM(html)
    const document = dom.window.document

    // タイトルを抽出
    const title = this.extractTitle(document)

    // 本文を抽出
    const body = this.extractBody(document)

    // 日付を抽出
    const publishedAt = this.extractDate(document, html)

    // タグを生成
    const tags = this.generateTags(title, body, sourceType)

    // タイプを判定
    const type = this.determineType(sourceType, title, body)

    return [
      {
        type,
        title,
        body,
        publishedAt,
        url: sourceUrl,
        tags,
      },
    ]
  }

  private extractTitle(document: Document): string {
    // <title>タグから抽出
    const titleEl = document.querySelector('title')
    if (titleEl?.textContent) {
      return titleEl.textContent.trim()
    }

    // <h1>から抽出
    const h1 = document.querySelector('h1')
    if (h1?.textContent) {
      return h1.textContent.trim()
    }

    return 'タイトルなし'
  }

  private extractBody(document: Document): string {
    // メインコンテンツエリアを探す
    const mainSelectors = [
      'main',
      '[role="main"]',
      '#main',
      '#content',
      '.content',
      'article',
    ]

    for (const selector of mainSelectors) {
      const el = document.querySelector(selector)
      if (el?.textContent) {
        return this.cleanText(el.textContent)
      }
    }

    // bodyから抽出（フォールバック）
    const body = document.querySelector('body')
    if (body?.textContent) {
      return this.cleanText(body.textContent)
    }

    return ''
  }

  private extractDate(document: Document, html: string): Date | null {
    // よくある日付パターン
    const datePatterns = [
      /(\d{4})[年\/\-](\d{1,2})[月\/\-](\d{1,2})日?/,
      /(\d{4})\.(\d{1,2})\.(\d{1,2})/,
      /令和(\d{1,2})年(\d{1,2})月(\d{1,2})日/,
    ]

    // metaタグから探す
    const dateMetaSelectors = [
      'meta[property="article:published_time"]',
      'meta[name="date"]',
      'meta[name="pubdate"]',
    ]

    for (const selector of dateMetaSelectors) {
      const meta = document.querySelector(selector)
      const content = meta?.getAttribute('content')
      if (content) {
        const date = new Date(content)
        if (!isNaN(date.getTime())) {
          return date
        }
      }
    }

    // HTML全体から日付パターンを探す
    for (const pattern of datePatterns) {
      const match = html.match(pattern)
      if (match) {
        if (match[0].includes('令和')) {
          // 令和年を西暦に変換
          const reiwaYear = parseInt(match[1])
          const year = 2018 + reiwaYear
          const month = parseInt(match[2])
          const day = parseInt(match[3])
          return new Date(year, month - 1, day)
        } else {
          const year = parseInt(match[1])
          const month = parseInt(match[2])
          const day = parseInt(match[3])
          return new Date(year, month - 1, day)
        }
      }
    }

    return null
  }

  private generateTags(title: string, body: string, sourceType: string): string[] {
    const tags: string[] = []
    const text = (title + ' ' + body).toLowerCase()

    // カテゴリタグ
    const categoryKeywords = {
      IT関連: ['システム', 'it', 'ict', 'デジタル', 'ソフトウェア', 'アプリ', 'web'],
      建設: ['建設', '工事', '施工', '道路', '橋', 'インフラ'],
      環境: ['環境', 'エコ', '再生可能', '脱炭素', 'sdgs'],
      医療福祉: ['医療', '福祉', '介護', '健康', '病院'],
      教育: ['教育', '学校', '学習', '研修'],
      防災: ['防災', '災害', '避難', '耐震'],
    }

    for (const [tag, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some((kw) => text.includes(kw))) {
        tags.push(tag)
      }
    }

    // ソースタイプに基づくタグ
    if (sourceType === 'tender') {
      tags.push('入札')
    } else if (sourceType === 'subsidy') {
      tags.push('補助金')
    }

    return tags
  }

  private determineType(
    sourceType: string,
    title: string,
    body: string
  ): IntelType {
    const text = (title + ' ' + body).toLowerCase()

    // ソースタイプをベースに判定
    if (sourceType === 'tender' || text.includes('入札') || text.includes('入札公告')) {
      return IntelType.tender
    }

    if (
      sourceType === 'subsidy' ||
      text.includes('補助金') ||
      text.includes('助成金') ||
      text.includes('交付金')
    ) {
      return IntelType.subsidy
    }

    return IntelType.news
  }

  private cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // 連続する空白を1つに
      .replace(/\n\s*\n/g, '\n') // 連続する改行を1つに
      .trim()
  }
}
