function SummaryStats({
  summary,
  cacheStats,
  cacheEnabled,
  onToggleCache,
  onClearExpiredCache,
  onClearCache
}) {
  return (
    <>
      {/* Summary Statistics */}
      {summary && (
        <div className="admin-section">
          <h2>Request overview</h2>
          <p className="admin-description">Recorded requests include cache hits. Tokens are reported for model calls; cached responses use zero model tokens.</p>
          <div className="admin-stats-grid">
            <div className="stat-card">
              <div className="stat-label">Recorded requests</div>
              <div className="stat-value">{summary.total_calls}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Success Rate</div>
              <div className="stat-value">
                {summary.total_calls > 0
                  ? Math.round((summary.successful_calls / summary.total_calls) * 100)
                  : 0}%
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Tokens</div>
              <div className="stat-value">{summary.total_tokens.toLocaleString()}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Avg latency</div>
              <div className="stat-value">{(summary.avg_latency_ms / 1000).toFixed(2)}s</div>
            </div>
          </div>
        </div>
      )}

      {/* Cache Statistics */}
      {cacheStats && (
        <div className="admin-section">
          <div className="admin-cache-header">
            <h2>Response cache</h2>
            <div className="admin-cache-actions">
              <button className="secondary" aria-pressed={cacheEnabled === null ? undefined : cacheEnabled} disabled={cacheEnabled === null} onClick={onToggleCache}>{cacheEnabled === null ? 'Status unavailable' : cacheEnabled ? 'Cache on' : 'Cache off'}</button>
              <button className="secondary" onClick={onClearExpiredCache}>Clear expired</button>
              <button className="secondary" onClick={onClearCache}>Clear all</button>
            </div>
          </div>
          <p className="admin-description">Saved responses expire after the time shown. Accesses include the initial save.</p>
          <div className="admin-stats-grid">
            <div className="stat-card">
              <div className="stat-label">Cached Entries</div>
              <div className="stat-value">{cacheStats.total_entries}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Accesses</div>
              <div className="stat-value">{cacheStats.total_accesses}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Avg Accesses/Entry</div>
              <div className="stat-value">{cacheStats.avg_accesses_per_entry}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">TTL (Hours)</div>
              <div className="stat-value">{cacheStats.ttl_hours}h</div>
            </div>
          </div>
        </div>
      )}

      {/* Operation Breakdown */}
      {summary && summary.operation_breakdown && (
        <div className="admin-section">
          <h2>Operation Breakdown</h2>
          <div className="operation-breakdown">
            {Object.keys(summary.operation_breakdown).length === 0 && <p className="admin-description">No requests recorded yet.</p>}
            {Object.entries(summary.operation_breakdown).map(([op, count]) => (
              <div key={op} className="operation-row">
                <span className="operation-name">{op.replace(/_/g, ' ')}</span>
                <span className="operation-count">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

export default SummaryStats
