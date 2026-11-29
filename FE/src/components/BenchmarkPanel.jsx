import { lazy, Suspense, useState } from 'react'
import { runBenchmark } from '../api/client.js'
import { ALGORITHMS, formatDistance } from '../constants.js'

const BenchmarkCharts = lazy(() => import('./BenchmarkCharts.jsx'))

const formatAverage = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const CSV_COLUMNS = ['pair', 'start_node', 'goal_node', 'straight_m', 'algorithm', 'distance_m', 'runtime_ms', 'visited_count']

function downloadCsv(data) {
  const lines = data.rows.map(row => CSV_COLUMNS.map(column => row[column]).join(','))
  const blob = new Blob([[CSV_COLUMNS.join(','), ...lines].join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `benchmark-seed${data.seed}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function BenchmarkPanel() {
  const [input, setInput] = useState('20')
  const [seedInput, setSeedInput] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function run(event) {
    event.preventDefault()
    const n = Number(input)
    const seed = seedInput.trim() === '' ? undefined : Number(seedInput)
    if (loading || !Number.isInteger(n) || n < 1 || n > 500) return
    if (seed !== undefined && !Number.isSafeInteger(seed)) {
      setError('Seed phải là số nguyên hoặc để trống.')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    try {
      setResult({ requested: n, data: await runBenchmark(n, seed) })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const data = result?.data
  const rows = data && [
    ['Độ dài', item => formatDistance(item.avg_distance_m)],
    ['Thời gian trung bình', item => `${formatAverage.format(item.avg_runtime_ms)} ms`],
    ['Thời gian trung vị', item => `${formatAverage.format(item.median_runtime_ms)} ms`],
    ['Số nút đã duyệt', item => formatAverage.format(item.avg_visited_count)],
  ]

  return (
    <section className="benchmark-panel" aria-labelledby="benchmark-heading">
      <h2 id="benchmark-heading">Đánh giá thực nghiệm (Benchmark)</h2>
      <p className="route-disclosure">
        Chạy cả Dijkstra và A* trên cùng các cặp nút ngẫu nhiên của bản đồ. Cùng seed thì chọn lại cùng các cặp điểm.
      </p>
      <form className="benchmark-form" onSubmit={run}>
        <label htmlFor="benchmark-pairs">Số cặp điểm (1–500)</label>
        <input
          id="benchmark-pairs"
          type="number"
          min="1"
          max="500"
          step="1"
          required
          value={input}
          disabled={loading}
          onChange={event => setInput(event.target.value)}
        />
        <label htmlFor="benchmark-seed">Seed (tùy chọn)</label>
        <input
          id="benchmark-seed"
          type="number"
          step="1"
          placeholder="ngẫu nhiên"
          value={seedInput}
          disabled={loading}
          onChange={event => setSeedInput(event.target.value)}
        />
        <button className="primary-action" type="submit" disabled={loading}>Chạy benchmark</button>
      </form>
      {loading && <p className="benchmark-status" role="status">Đang chạy benchmark…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {data && (
        <>
          <p className="benchmark-status" role="status">
            {data.pair_count === 0
              ? `Không tìm được cặp điểm có đường đi để đo (seed ${data.seed}).`
              : `Đã đo ${data.pair_count}/${result.requested} cặp điểm (seed ${data.seed}).`}
          </p>
          {data.pair_count > 0 && (
            <>
              <table className="stats-table" aria-label="Số liệu benchmark tổng hợp">
                <thead>
                  <tr>
                    <th scope="col">Chỉ số</th>
                    {data.summary.map(({ algorithm }) => (
                      <th scope="col" key={algorithm}>{ALGORITHMS[algorithm].label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, format]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      {data.summary.map(item => <td key={item.algorithm}>{format(item)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="benchmark-status">
                A* chạy nhanh hơn Dijkstra ở <strong>{data.astar_faster_count}/{data.pair_count}</strong> cặp điểm.
              </p>
              <button className="benchmark-download" type="button" onClick={() => downloadCsv(data)}>Tải CSV</button>
              <Suspense fallback={null}>
                <BenchmarkCharts data={data} />
              </Suspense>
            </>
          )}
        </>
      )}
    </section>
  )
}
