import { NextRequest, NextResponse } from 'next/server'
import { generateHTMLTemplate } from '@/lib/pdf-template'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    const { chromium } = await import('playwright-core')
    
    const isVercel = process.env.VERCEL === '1'
    
    let browser
    if (isVercel) {
      const chromiumPkg = await import('@sparticuz/chromium')
      browser = await chromium.launch({
        executablePath: await chromiumPkg.default.executablePath(),
        args: chromiumPkg.default.args,
        headless: true,
      })
    } else {
      try {
        browser = await chromium.launch({
          headless: true,
        })
      } catch (error) {
        console.error('Failed to launch Chromium:', error)
        throw new Error('Chromium browser not found. Please install it by running: npx playwright install chromium')
      }
    }

    const page = await browser.newPage()
    const html = generateHTMLTemplate(data)
    
    await page.setContent(html, { waitUntil: 'networkidle' })
    
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '10px',
        right: '10px',
        bottom: '10px',
        left: '10px',
      },
      preferCSSPageSize: true,
      displayHeaderFooter: false,
    })

    await browser.close()

    return new NextResponse(Buffer.from(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="impact-report-${data.startDateStr}-to-${data.endDateStr}.pdf"`,
      },
    })
  } catch (error) {
    console.error('Error generating PDF:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      { error: `Failed to generate PDF: ${errorMessage}` },
      { status: 500 }
    )
  }
}

