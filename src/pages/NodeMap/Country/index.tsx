import { useEffect, useRef } from 'react'
import { initPieChart } from '../pieChart'
import type { NodePeer } from '../types'
import { isMobileDevice } from '../utils'
import styles from './index.module.scss'

interface CountryProps {
  data: NodePeer[]
}

interface CountryCount {
  [key: string]: number
}

const Country = ({ data }: CountryProps) => {
  const countryCount: CountryCount = {}

  data.forEach(({ country }) => {
    if (country in countryCount) {
      countryCount[country] += 1
    } else {
      countryCount[country] = 1
    }
  })

  const total: number = Object.values(countryCount).reduce((sum, value) => sum + value, 0)

  const filteredEntries: [string, number][] = Object.entries(countryCount).filter(
    ([, value]) => total > 0 && value / total >= 0.01,
  )

  const othersValue: number = Object.values(countryCount)
    .filter(value => total > 0 && value / total < 0.01)
    .reduce((sum, value) => sum + value, 0)

  const filteredData: CountryCount = Object.fromEntries(
    othersValue > 0 ? [...filteredEntries, ['others', othersValue]] : filteredEntries,
  )

  const chartRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!chartRef.current) return undefined

    const graphData = Object.keys(filteredData)
      .sort((a, b) => filteredData[b] - filteredData[a])
      .map(key => ({
        name: key,
        value: filteredData[key],
      }))

    const myChart = initPieChart(chartRef.current)
    const resizeHandler = () => {
      myChart.resize()
    }

    window.addEventListener('resize', resizeHandler)
    myChart.setOption({
      tooltip: {
        trigger: 'item',
      },
      series: [
        {
          name: 'Country/Region',
          type: 'pie',
          radius: isMobileDevice() ? '50%' : '70%',
          data: graphData,
          label: {
            color: '#FFF',
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
        },
      ],
    })
    return () => {
      window.removeEventListener('resize', resizeHandler)
      myChart.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  return (
    <div className={styles.country}>
      <div className="ckbHeaderBar">Nodes by Country/Region</div>
      <div ref={chartRef} id="countryGraph" className={styles.countryGraph} />
      <div className="ckbFooterLabel"># of nodes</div>
    </div>
  )
}

export default Country
