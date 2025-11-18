#!/usr/bin/env node
/**
 * CLI tool for Local Government Intel Observer
 *
 * Provides command-line utilities for managing the system
 */

import { Command } from 'commander'
import { prisma } from '../lib/prisma'
import { createLogger } from '../lib/logger'
import { RuleBasedScoringAdapter } from '../lib/adapters/scoring'

const logger = createLogger('CLI')
const program = new Command()

program
  .name('intel-cli')
  .description('Local Government Intelligence Observer CLI')
  .version('0.1.0')

// Stats command
program
  .command('stats')
  .description('Display system statistics')
  .action(async () => {
    try {
      const [sources, rawPages, intelItems, watchLists, alerts] = await Promise.all([
        prisma.sourceSite.count(),
        prisma.rawPage.count(),
        prisma.intelItem.count(),
        prisma.watchList.count(),
        prisma.alert.count(),
      ])

      const itemsByType = await prisma.intelItem.groupBy({
        by: ['type'],
        _count: true,
      })

      const itemsByStatus = await prisma.intelItem.groupBy({
        by: ['status'],
        _count: true,
      })

      console.log('\n📊 System Statistics')
      console.log('═══════════════════')
      console.log(`Sources:     ${sources}`)
      console.log(`Raw Pages:   ${rawPages}`)
      console.log(`Intel Items: ${intelItems}`)
      console.log(`Watch Lists: ${watchLists}`)
      console.log(`Alerts:      ${alerts}`)
      console.log('\nBy Type:')
      itemsByType.forEach((item) => console.log(`  ${item.type}: ${item._count}`))
      console.log('\nBy Status:')
      itemsByStatus.forEach((item) => console.log(`  ${item.status}: ${item._count}`))
      console.log('')
    } catch (error) {
      console.error('Error:', error)
      process.exit(1)
    } finally {
      await prisma.$disconnect()
    }
  })

// List command
program
  .command('list <entity>')
  .description('List entities (sources, intel, watchlists, alerts)')
  .option('-l, --limit <number>', 'Limit results', '10')
  .action(async (entity: string, options) => {
    try {
      const limit = parseInt(options.limit)

      switch (entity) {
        case 'sources':
          const sources = await prisma.sourceSite.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
          })
          console.table(
            sources.map((s) => ({
              ID: s.id.substring(0, 8),
              Name: s.name,
              Prefecture: s.prefecture,
              Type: s.type,
              Active: s.isActive ? '✓' : '✗',
            }))
          )
          break

        case 'intel':
          const items = await prisma.intelItem.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { rawPage: { include: { source: true } } },
          })
          console.table(
            items.map((i) => ({
              ID: i.id.substring(0, 8),
              Title: i.title.substring(0, 40),
              Type: i.type,
              Score: i.score || 'N/A',
              Status: i.status,
              Source: i.rawPage.source.name.substring(0, 20),
            }))
          )
          break

        case 'watchlists':
          const watchLists = await prisma.watchList.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
          })
          console.table(
            watchLists.map((w) => ({
              ID: w.id.substring(0, 8),
              Name: w.name,
              Keywords: (w.keywords as string[]).length,
              Active: w.isActive ? '✓' : '✗',
            }))
          )
          break

        case 'alerts':
          const alerts = await prisma.alert.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
          })
          console.table(
            alerts.map((a) => ({
              ID: a.id.substring(0, 8),
              Name: a.name,
              Trigger: a.triggerType,
              Active: a.isActive ? '✓' : '✗',
              Triggered: a.triggerCount,
            }))
          )
          break

        default:
          console.error(`Unknown entity: ${entity}`)
          console.log('Valid entities: sources, intel, watchlists, alerts')
          process.exit(1)
      }
    } catch (error) {
      console.error('Error:', error)
      process.exit(1)
    } finally {
      await prisma.$disconnect()
    }
  })

// Rescore command
program
  .command('rescore')
  .description('Recalculate scores for all intel items')
  .option('--threshold <number>', 'Only rescore items above threshold', '0')
  .action(async (options) => {
    try {
      const threshold = parseFloat(options.threshold)
      const scorer = new RuleBasedScoringAdapter()

      const items = await prisma.intelItem.findMany({
        where: {
          OR: [{ score: null }, { score: { gte: threshold } }],
        },
      })

      console.log(`\n🎯 Rescoring ${items.length} items...\n`)

      let updated = 0
      for (const item of items) {
        const result = await scorer.score({
          title: item.title,
          body: item.body,
          type: item.type,
          tags: item.tags as string[],
          publishedAt: item.publishedAt,
          metadata: item.metadata as Record<string, any>,
        })

        await prisma.intelItem.update({
          where: { id: item.id },
          data: { score: result.score },
        })

        updated++
        console.log(`✓ ${item.title.substring(0, 50)}... → ${result.score}`)
      }

      console.log(`\n✅ Rescored ${updated} items`)
    } catch (error) {
      console.error('Error:', error)
      process.exit(1)
    } finally {
      await prisma.$disconnect()
    }
  })

// Export command
program
  .command('export <format>')
  .description('Export data (json, csv)')
  .option('-e, --entity <type>', 'Entity type to export', 'intel')
  .option('-o, --output <file>', 'Output file')
  .action(async (format: string, options) => {
    try {
      if (format !== 'json' && format !== 'csv') {
        console.error('Invalid format. Use: json or csv')
        process.exit(1)
      }

      let data: any[]
      switch (options.entity) {
        case 'intel':
          data = await prisma.intelItem.findMany({
            include: { rawPage: { include: { source: true } } },
          })
          break
        case 'sources':
          data = await prisma.sourceSite.findMany()
          break
        default:
          console.error(`Unknown entity: ${options.entity}`)
          process.exit(1)
      }

      if (format === 'json') {
        const output = JSON.stringify(data, null, 2)
        if (options.output) {
          const fs = await import('fs/promises')
          await fs.writeFile(options.output, output)
          console.log(`✓ Exported to ${options.output}`)
        } else {
          console.log(output)
        }
      } else if (format === 'csv') {
        // Simple CSV export
        console.log('CSV export not yet implemented. Use JSON for now.')
      }
    } catch (error) {
      console.error('Error:', error)
      process.exit(1)
    } finally {
      await prisma.$disconnect()
    }
  })

program.parse()
