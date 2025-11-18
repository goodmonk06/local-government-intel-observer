import { chromium, Browser, Page } from 'playwright'
import { createHash } from 'crypto'
import { prisma } from './prisma'

export interface ScraperOptions {
  headless?: boolean
  timeout?: number
}

export class Scraper {
  private browser: Browser | null = null

  async init(options: ScraperOptions = {}) {
    this.browser = await chromium.launch({
      headless: options.headless ?? true,
    })
  }

  async close() {
    if (this.browser) {
      await this.browser.close()
      this.browser = null
    }
  }

  async scrapeUrl(sourceId: string, url: string): Promise<string> {
    if (!this.browser) {
      throw new Error('Browser not initialized. Call init() first.')
    }

    const page = await this.browser.newPage()
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 })

      // JavaScriptレンダリング後のHTMLを取得
      const html = await page.content()

      // HTMLのハッシュを計算
      const hash = this.hashContent(html)

      // RawPageとして保存
      await prisma.rawPage.create({
        data: {
          sourceId,
          url,
          html,
          hash,
        },
      })

      return hash
    } finally {
      await page.close()
    }
  }

  async scrapeMultiplePages(
    sourceId: string,
    urls: string[]
  ): Promise<{ url: string; hash: string }[]> {
    const results = []

    for (const url of urls) {
      try {
        console.log(`Scraping: ${url}`)
        const hash = await this.scrapeUrl(sourceId, url)
        results.push({ url, hash })
      } catch (error) {
        console.error(`Failed to scrape ${url}:`, error)
      }
    }

    return results
  }

  private hashContent(content: string): string {
    return createHash('sha256').update(content).digest('hex')
  }
}

// ページからリンクを抽出するヘルパー
export async function extractLinks(
  page: Page,
  selector: string,
  baseUrl?: string
): Promise<string[]> {
  const links = await page.$$eval(selector, (elements) =>
    elements.map((el) => (el as HTMLAnchorElement).href)
  )

  if (baseUrl) {
    return links.map((link) => new URL(link, baseUrl).href)
  }

  return links
}

// テキストコンテンツを抽出するヘルパー
export async function extractText(
  page: Page,
  selector: string
): Promise<string> {
  const element = await page.$(selector)
  if (!element) return ''
  return await element.textContent() || ''
}
