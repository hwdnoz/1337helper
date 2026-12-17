function RecentCallsList({ metrics, onCallClick }) {
  return (
    <div className="admin-section">
      <h2>Recent requests ({metrics.length})</h2>
      <p className="admin-description">Select a request to inspect its prompt and response. Cached responses show zero model tokens.</p>
      <div className="metrics-list">
        {metrics.length === 0 && <p className="admin-description">No requests recorded yet.</p>}
        {metrics.map((metric, idx) => (
          <button
            type="button"
            key={metric.id || idx}
            className="metric-card clickable"
            onClick={() => onCallClick(metric.id)}
          >
            <div className="metric-header">
              <span className={`metric-status ${metric.success ? 'success' : 'error'}`}>
                {metric.success ? '✓' : '✗'}
              </span>
              <span className="metric-operation">{metric.operation_type.replaceAll('_', ' ')} {metric.metadata?.cache_hit === true ? ' · cached' : ''}</span>
              <span className="metric-time">{new Date(metric.timestamp).toLocaleTimeString()}</span>
            </div>
            <div className="metric-details">
              <div className="metric-detail">
                <span className="detail-label">Tokens:</span>
                <span className="detail-value">
                  {metric.tokens_sent} sent → {metric.tokens_received} received ({metric.total_tokens} total)
                </span>
              </div>
              <div className="metric-detail">
                <span className="detail-label">Latency:</span>
                <span className="detail-value">{(metric.latency_ms / 1000).toFixed(2)}s</span>
              </div>
              {metric.error && (
                <div className="metric-detail error">
                  <span className="detail-label">Error:</span>
                  <span className="detail-value">{metric.error}</span>
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

export default RecentCallsList
