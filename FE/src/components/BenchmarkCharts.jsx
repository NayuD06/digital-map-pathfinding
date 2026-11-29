// Biểu đồ của tab Benchmark: số liệu trung bình và số nút đã duyệt theo khoảng cách đường chim bay.
// Tách riêng để App chỉ tải Recharts khi đã có kết quả benchmark.
import { CartesianGrid, Legend, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { ALGORITHMS } from '../constants.js'
import CompareChart from './CompareChart.jsx'

const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })

function VisitedByDistance({ rows }) {
  return (
    <section className="comparison-chart" aria-labelledby="benchmark-scatter-heading">
      <h2 id="benchmark-scatter-heading">Số nút đã duyệt theo khoảng cách đường chim bay</h2>
      <div className="comparison-chart-metric">
        <ResponsiveContainer width="100%" height={220} minWidth={0}>
          <ScatterChart margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#e6edf4" strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey="straight_m"
              name="Khoảng cách"
              tick={{ fontSize: 10 }}
              tickFormatter={(value) => `${numberFormat.format(value / 1000)} km`}
            />
            <YAxis type="number" dataKey="visited_count" name="Số nút đã duyệt" width={52} tick={{ fontSize: 10 }} />
            <Tooltip
              formatter={(value, name) => (name === 'Khoảng cách'
                ? [`${numberFormat.format(value / 1000)} km`, name]
                : [Math.round(value).toLocaleString('vi-VN'), name])}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {Object.entries(ALGORITHMS).map(([key, { label, color }]) => (
              <Scatter
                key={key}
                name={label}
                data={rows.filter(row => row.algorithm === key)}
                fill={color}
                fillOpacity={0.7}
                isAnimationActive={false}
              />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

export default function BenchmarkCharts({ data }) {
  // Đưa số liệu trung bình về cùng dạng kết quả tìm đường để dùng lại CompareChart.
  const averages = data.summary.map(item => ({
    algorithm: item.algorithm,
    distance_m: item.avg_distance_m,
    runtime_ms: item.avg_runtime_ms,
    visited_count: item.avg_visited_count,
  }))
  return (
    <>
      <CompareChart results={averages} title="Trung bình trên các cặp điểm" />
      <VisitedByDistance rows={data.rows} />
    </>
  )
}
