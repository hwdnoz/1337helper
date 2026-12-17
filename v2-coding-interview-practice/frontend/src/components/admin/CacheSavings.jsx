import { useState } from 'react'

export default function CacheSavings({ metrics, model }) {
  const [inputPrice, setInputPrice] = useState('')
  const [outputPrice, setOutputPrice] = useState('')
  const requests = metrics.filter(metric => metric.success && metric.metadata?.model === model)
  const hits = requests.filter(metric => metric.metadata?.cache_hit === true)
  const modelCalls = requests.filter(metric => metric.metadata?.cache_hit !== true)
  const estimatedInput = hits.reduce((sum, metric) => sum + Math.ceil((metric.prompt_length || 0) / 4), 0)
  const estimatedOutput = hits.reduce((sum, metric) => sum + Math.ceil((metric.response_length || 0) / 4), 0)
  const actualInput = modelCalls.reduce((sum, metric) => sum + (metric.tokens_sent || 0), 0)
  const actualOutput = modelCalls.reduce((sum, metric) => sum + (metric.tokens_received || 0), 0)
  const validPrices = inputPrice !== '' && outputPrice !== '' && Number.isFinite(Number(inputPrice)) && Number.isFinite(Number(outputPrice)) && Number(inputPrice) >= 0 && Number(outputPrice) >= 0
  const cost = (input, output) => ((input * Number(inputPrice) + output * Number(outputPrice)) / 1000000).toLocaleString(undefined, { style: 'currency', currency: 'USD', minimumFractionDigits: 4, maximumFractionDigits: 4 })
  return (
    <section className="admin-section">
      <h2>Estimated cache savings</h2>
      <p className="admin-description">Estimate for {model}, using the most recent {metrics.length} recorded requests. Enter the prices that apply to your account per million tokens.</p>
      <div className="admin-price-inputs">
        <label>Input price ($ / million tokens)<input type="number" min="0" step="any" value={inputPrice} onChange={event => setInputPrice(event.target.value)} placeholder="0.00" /></label>
        <label>Output price ($ / million tokens)<input type="number" min="0" step="any" value={outputPrice} onChange={event => setOutputPrice(event.target.value)} placeholder="0.00" /></label>
      </div>
      <div className="admin-stats-grid">
        <div className="stat-card"><div className="stat-label">Recorded cache hits</div><div className="stat-value">{hits.length}</div></div>
        <div className="stat-card"><div className="stat-label">Estimated savings</div><div className="stat-value">{validPrices ? cost(estimatedInput, estimatedOutput) : 'Enter prices'}</div></div>
        <div className="stat-card"><div className="stat-label">Estimated model call cost</div><div className="stat-value">{validPrices ? cost(actualInput, actualOutput) : 'Enter prices'}</div></div>
      </div>
      <p className="admin-description">Savings estimate uses roughly one token per four characters of cached prompt and response. Model call cost uses recorded token counts, which can be estimates when provider usage is unavailable. These figures exclude retrieval and other charges, pricing tiers, taxes, discounts, and unrecorded historical hits. They are not billing totals.</p>
    </section>
  )
}
