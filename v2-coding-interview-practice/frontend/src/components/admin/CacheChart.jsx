const OPERATIONS = [
  ['leetcode_solve', 'Solutions'],
  ['test_case_generation', 'Test cases'],
  ['code_modification', 'Code changes']
]

export default function CacheChart({ metrics, cacheEnabled }) {
  const known = metrics.filter(metric => typeof metric.metadata?.cache_hit === 'boolean')
  const unknown = metrics.filter(metric => typeof metric.metadata?.cache_hit !== 'boolean').length
  return (
    <section className="admin-section">
      <h2>Cache results</h2>
      <p className="admin-description">Cache is {cacheEnabled === null ? 'status unavailable' : cacheEnabled ? 'on' : 'off'}. Counts cover the most recent {metrics.length} recorded requests. Older requests and requests made with caching off may have no recorded cache status.</p>
      {known.length === 0 ? <p>No requests with cache status have been recorded yet.</p> : (
        <div className="table-container"><table className="data-table">
          <thead><tr><th>Request</th><th>Cache hits</th><th>Cache misses</th></tr></thead>
          <tbody>{OPERATIONS.map(([type, label]) => {
            const entries = known.filter(metric => metric.operation_type === type)
            return <tr key={type}><td>{label}</td><td>{entries.filter(metric => metric.metadata.cache_hit).length}</td><td>{entries.filter(metric => !metric.metadata.cache_hit).length}</td></tr>
          })}</tbody>
        </table></div>
      )}
      {unknown > 0 && <p className="admin-description">{unknown} requests have no cache status and are excluded from these counts.</p>}
    </section>
  )
}
