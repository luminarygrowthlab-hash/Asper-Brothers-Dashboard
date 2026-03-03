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
  startDateStr: string
  endDateStr: string
  generatedAtStr: string
}

export function generateHTMLTemplate(data: ExportData): string {
  const formatLitres = (litres: number) => {
    if (litres >= 1000) {
      return `${(litres / 1000).toFixed(1)}kL`
    }
    return `${Math.round(litres)}L`
  }

  const maxProduction = Math.max(...data.chartData.map(d => d.production), 1)
  const chartHeight = 180
  const yAxisSteps = 6
  
  const formatYAxisValue = (value: number) => {
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}k`
    }
    return value.toString()
  }
  
  const yStepValue = Math.ceil(maxProduction / yAxisSteps)
  const maxYValue = yStepValue * yAxisSteps
  const yAxisValues = Array.from({ length: yAxisSteps + 1 }, (_, i) => (yAxisSteps - i) * yStepValue)

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Impact Overview</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;700&family=Roboto:wght@400;500;700&display=swap');
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Roboto', sans-serif;
      background: #ffffff;
      padding: 28px;
      color: #000000;
      width: 100%;
    }
    
    .header {
      margin-bottom: 32px;
    }
    
    .header h1 {
      font-family: 'Poppins', sans-serif;
      font-size: 24px;
      font-weight: 500;
      line-height: 125%;
      color: #000000;
      margin-bottom: 8px;
    }
    
    .header-info {
      font-family: 'Roboto', sans-serif;
      font-size: 14px;
      color: rgba(0, 0, 0, 0.75);
      line-height: 1.5;
    }
    
    .kpi-container {
      display: flex;
      flex-direction: row;
      align-items: flex-start;
      gap: 32px;
      margin-bottom: 32px;
      width: 100%;
    }
    
    .kpi-card {
      position: relative;
      flex: 1;
      height: 200px;
      background: #FFFFFF;
      border: 1px solid rgba(204, 204, 204, 0.5);
      border-radius: 24px;
    }
    
    .kpi-content {
      position: absolute;
      left: 32px;
      top: calc(50% - 54px);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 10px;
    }
    
    .kpi-label {
      font-family: 'Poppins', sans-serif;
      font-size: 14px;
      font-weight: 500;
      line-height: 125%;
      color: #9CA3AF;
    }
    
    .kpi-value {
      font-family: 'Poppins', sans-serif;
      font-size: 40px;
      font-weight: 700;
      line-height: 125%;
      color: rgba(0, 0, 0, 0.86);
    }
    
    .chart-container {
      width: 100%;
      background: #FFFFFF;
      border: 1px solid rgba(204, 204, 204, 0.5);
      border-radius: 24px;
      margin-bottom: 32px;
      padding: 24px;
    }
    
    .chart-wrapper {
      display: flex;
      width: 100%;
      gap: 12px;
    }
    
    .chart-y-axis-left {
      width: 40px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: ${chartHeight}px;
      padding-right: 8px;
    }
    
    .chart-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      height: ${chartHeight}px;
    }
    
    .chart-grid-lines {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      margin-bottom: 30px;
    }
    
    .chart-grid-line {
      width: 100%;
      height: 1px;
      background: rgba(0, 0, 0, 0.1);
    }
    
    .chart-bars-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-around;
      height: ${chartHeight}px;
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 30px;
    }
    
    .chart-bar-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 100%;
      justify-content: flex-end;
      padding: 0 8px;
    }
    
    .chart-bar {
      width: 100%;
      background: #83EBF7;
      margin-bottom: 0;
    }
    
    .chart-x-labels {
      display: flex;
      justify-content: space-around;
      margin-top: 8px;
      height: 30px;
    }
    
    .chart-x-label {
      flex: 1;
      text-align: center;
      font-family: 'Roboto', sans-serif;
      font-size: 12px;
      line-height: 166%;
      color: rgba(0, 0, 0, 0.87);
    }
    
    .chart-y-axis-right {
      width: 40px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: ${chartHeight}px;
      padding-left: 8px;
    }
    
    .chart-y-label {
      font-family: 'Roboto', sans-serif;
      font-size: 10px;
      line-height: 14px;
      color: rgba(0, 0, 0, 0.87);
      text-align: right;
      height: ${chartHeight / yAxisSteps}px;
      display: flex;
      align-items: center;
    }
    
    .summary-container {
      width: 100%;
      background: #FFFFFF;
      border: 1px solid rgba(204, 204, 204, 0.5);
      border-radius: 20px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
    }
    
    .summary-badge {
      display: flex;
      flex-direction: row;
      justify-content: center;
      align-items: center;
      padding: 8px 16px;
      gap: 10px;
      height: 36px;
      background: #63BAFF;
      border-radius: 120px;
    }
    
    .summary-badge span {
      font-family: 'Poppins', sans-serif;
      font-size: 14px;
      font-weight: 700;
      line-height: 20px;
      color: #FFFFFF;
    }
    
    .summary-text {
      width: 100%;
      font-family: 'Roboto', sans-serif;
      font-size: 16px;
      font-weight: 400;
      line-height: 200%;
      letter-spacing: -0.005em;
      color: rgba(0, 0, 0, 0.75);
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>Impact Overview</h1>
    <div class="header-info">
      <div>Reporting period: From ${data.startDateStr} – To ${data.endDateStr}</div>
      <div>Generated at: ${data.generatedAtStr}</div>
    </div>
  </div>
  
  <div class="kpi-container">
    <div class="kpi-card">
      <div class="kpi-content">
        <div class="kpi-label">Litres Produced</div>
        <div class="kpi-value">${formatLitres(data.kpiData.litresProduced)}</div>
      </div>
    </div>
    <div class="kpi-card">
      <div class="kpi-content">
        <div class="kpi-label">Households Served</div>
        <div class="kpi-value">${data.kpiData.householdsServed !== null && data.kpiData.householdsServed !== undefined ? data.kpiData.householdsServed : '?'}</div>
      </div>
    </div>
  </div>
  
  <div class="chart-container">
    <div class="chart-wrapper">
      <div class="chart-y-axis-left">
        ${yAxisValues.map((value) => `
          <div class="chart-y-label" style="justify-content: flex-end;">${formatYAxisValue(value)}</div>
        `).join('')}
      </div>
      <div class="chart-main">
        <div class="chart-grid-lines">
          ${yAxisValues.map(() => '<div class="chart-grid-line"></div>').join('')}
          <div class="chart-bars-row">
            ${data.chartData.map((item) => {
              const barHeight = Math.round((item.production / maxYValue) * chartHeight)
              return `
                <div class="chart-bar-wrapper">
                  <div class="chart-bar" style="height: ${barHeight}px;"></div>
                </div>
              `
            }).join('')}
          </div>
        </div>
        <div class="chart-x-labels">
          ${data.chartData.map((item) => `
            <div class="chart-x-label">${item.region}</div>
          `).join('')}
        </div>
      </div>
      <div class="chart-y-axis-right">
        ${yAxisValues.map((value) => `
          <div class="chart-y-label" style="justify-content: flex-start;">${formatYAxisValue(value)}</div>
        `).join('')}
      </div>
    </div>
  </div>
  
  <div class="summary-container">
    <div class="summary-badge">
      <span>Summary</span>
    </div>
    <div class="summary-text">
      Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
    </div>
  </div>
</body>
</html>
  `
}

