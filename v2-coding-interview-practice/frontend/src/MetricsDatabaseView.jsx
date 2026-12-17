import ViewHeader from './components/admin/ViewHeader'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DatabaseTable from './components/DatabaseTable'
import './App.css'
import { API_URL } from './config'

function MetricsDatabaseView({ onLogout }) {
  const navigate = useNavigate()
  const [metrics, setMetrics] = useState([])
  const [loading, setLoading] = useState(true)
  const [limit, setLimit] = useState(100)

  useEffect(() => {
    loadData()
  }, [limit])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/observability/metrics?limit=${limit}`)
      const data = await res.json()
      if (data.success) {
        setMetrics(data.metrics)
      }
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  const columns = [
    { key: 'id', label: 'ID' },
    {
      key: 'timestamp',
      label: 'Timestamp',
      render: (row) => <td>{new Date(row.timestamp).toLocaleString()}</td>
    },
    { key: 'operation_type', label: 'Operation' },
    {
      key: 'model',
      label: 'Model',
      getValue: (row) => row.metadata?.model || 'N/A'
    },
    { key: 'tokens_sent', label: 'Tokens Sent' },
    { key: 'tokens_received', label: 'Tokens Received' },
    { key: 'total_tokens', label: 'Total Tokens' },
    {
      key: 'latency',
      label: 'Latency (s)',
      getValue: (row) => (row.latency_ms / 1000).toFixed(2)
    },
    {
      key: 'success',
      label: 'Success',
      render: (row) => (
        <td>
          <span className={`status-badge ${row.success ? 'success' : 'error'}`}>
            {row.success ? '✓' : '✗'}
          </span>
        </td>
      )
    },
    {
      key: 'prompt',
      label: 'Prompt',
      longText: true,
      getValue: (row) => row.prompt_preview
    },
    {
      key: 'response',
      label: 'Response',
      longText: true,
      getValue: (row) => row.response_preview
    }
  ]

  return (
    <div className="app admin-page">
      <ViewHeader title="Request history" description="Inspect recorded prompts, responses, token usage, latency, and errors. Cached responses use zero model tokens." onLogout={onLogout} />

      <div className="admin-view-actions">
        <label htmlFor="row-limit">Rows to show</label>
        <select id="row-limit" value={limit} onChange={event => setLimit(Number(event.target.value))}>
          {[50, 100, 250, 500].map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </div>

      <DatabaseTable
        data={metrics}
        columns={columns}
        loading={loading}
        onRefresh={loadData}
        emptyMessage="No data available"
      />
    </div>
  )
}

export default MetricsDatabaseView
