import { describe, it, expect } from 'vitest'
import { HTMLParser } from '@/lib/parser'

describe('HTMLParser', () => {
  const parser = new HTMLParser()

  describe('parse', () => {
    it('should extract title from <title> tag', () => {
      const html = `
        <html>
          <head><title>岐阜市入札情報</title></head>
          <body><p>内容</p></body>
        </html>
      `

      const result = parser.parse(html, 'https://example.com', 'tender')
      expect(result[0].title).toBe('岐阜市入札情報')
    })

    it('should extract title from <h1> if <title> is missing', () => {
      const html = `
        <html>
          <body>
            <h1>システム開発案件</h1>
            <p>詳細</p>
          </body>
        </html>
      `

      const result = parser.parse(html, 'https://example.com', 'tender')
      expect(result[0].title).toBe('システム開発案件')
    })

    it('should extract body content', () => {
      const html = `
        <html>
          <body>
            <main>
              <p>これは本文です</p>
            </main>
          </body>
        </html>
      `

      const result = parser.parse(html, 'https://example.com', 'tender')
      expect(result[0].body).toContain('これは本文です')
    })

    it('should determine type from source type', () => {
      const html = '<html><body><p>内容</p></body></html>'

      const tenderResult = parser.parse(html, 'https://example.com', 'tender')
      expect(tenderResult[0].type).toBe('tender')

      const subsidyResult = parser.parse(html, 'https://example.com', 'subsidy')
      expect(subsidyResult[0].type).toBe('subsidy')
    })

    it('should generate tags based on keywords', () => {
      const html = `
        <html>
          <head><title>システム開発案件</title></head>
          <body>
            <p>ICTシステムの構築について</p>
          </body>
        </html>
      `

      const result = parser.parse(html, 'https://example.com', 'tender')
      expect(result[0].tags).toContain('IT関連')
      expect(result[0].tags).toContain('入札')
    })

    it('should extract date from meta tags', () => {
      const html = `
        <html>
          <head>
            <meta property="article:published_time" content="2024-01-15T00:00:00Z">
            <title>案件</title>
          </head>
          <body><p>内容</p></body>
        </html>
      `

      const result = parser.parse(html, 'https://example.com', 'tender')
      expect(result[0].publishedAt).toBeInstanceOf(Date)
    })

    it('should handle HTML without date', () => {
      const html = '<html><head><title>案件</title></head><body><p>内容</p></body></html>'

      const result = parser.parse(html, 'https://example.com', 'tender')
      expect(result[0].publishedAt).toBeNull()
    })
  })
})
