interface ExportData {
  kpiData: {
    litresProduced: number
    householdsServed: number | null
  }
  chartData: Array<{
    region: string
    production: number
  }>
  dateRange: '7' | '30'
}

export function exportToCSV(data: ExportData) {
  const days = data.dateRange === '7' ? 7 : 30
  const today = new Date()
  const startDate = new Date(today)
  startDate.setDate(today.getDate() - (days - 1))
  
  const startDateStr = startDate.toISOString().split('T')[0]
  const endDateStr = today.toISOString().split('T')[0]
  
  const generatedAt = new Date()
  const generatedAtStr = generatedAt.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  
  const formatLitres = (litres: number) => {
    if (litres >= 1000) {
      return `${(litres / 1000).toFixed(1)}kL`
    }
    return `${Math.round(litres)}L`
  }
  
  let csvContent = 'Impact Overview\n'
  csvContent += `Reporting period: From ${startDateStr} – To ${endDateStr}\n`
  csvContent += `Generated at: ${generatedAtStr}\n\n`
  
  csvContent += 'Key Performance Indicators\n'
  csvContent += 'Metric,Value\n'
  csvContent += `Litres Produced,${formatLitres(data.kpiData.litresProduced)}\n`
  csvContent += `Households Served,${data.kpiData.householdsServed !== null && data.kpiData.householdsServed !== undefined ? data.kpiData.householdsServed : 'N/A'}\n\n`
  
  csvContent += 'Production by Region\n'
  csvContent += 'Region,Production (Liters)\n'
  data.chartData.forEach((item) => {
    csvContent += `${item.region},${item.production}\n`
  })
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', `impact-report-${startDateStr}-to-${endDateStr}.csv`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export async function exportToPDF(data: ExportData) {
  const days = data.dateRange === '7' ? 7 : 30
  const today = new Date()
  const startDate = new Date(today)
  startDate.setDate(today.getDate() - (days - 1))
  
  const startDateStr = startDate.toISOString().split('T')[0]
  const endDateStr = today.toISOString().split('T')[0]
  
  const generatedAt = new Date()
  const generatedAtStr = generatedAt.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })

  try {
    const response = await fetch('/api/export-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...data,
        startDateStr,
        endDateStr,
        generatedAtStr,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(errorData.error || `Failed to generate PDF: ${response.status}`)
    }

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `impact-report-${startDateStr}-to-${endDateStr}.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Error generating PDF:', error)
    alert(`Failed to generate PDF: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

