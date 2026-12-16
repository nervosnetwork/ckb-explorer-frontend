import { useEffect, useRef, useState } from 'react'
import { HelpCircle } from 'lucide-react'
import * as echarts from 'echarts'
import Popover from '../../../components/Popover'
import type { NodePeer } from '../types'
import { isMobileDevice } from '../utils'
import popoverStyles from '../popover.module.scss'
import styles from './index.module.scss'

interface VersionProps {
  data: NodePeer[]
}

interface VersionCount {
  [key: string]: number
}

const Version = ({ data }: VersionProps) => {
  const [unknownVersionNodeCount, setUnknownVersionNodeCount] = useState(0)
  const [knownVersionNodeCount, setKnownVersionNodeCount] = useState(0)
  const versionCount: VersionCount = {}
  let unknownNodes = 0

  data.forEach(({ version_short, version }) => {
    if (!version) {
      unknownNodes += 1
      return
    }

    if (version_short in versionCount) versionCount[version_short] += 1
    else versionCount[version_short] = 1
  })

  const chartRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sum = Object.values(versionCount).reduce((total, value) => total + value, 0)
    if (!chartRef.current) return undefined

    const graphData = Object.keys(versionCount)
      .map(key => ({
        name: key,
        value: versionCount[key],
      }))
      .sort((pre, next) => next.value - pre.value)
    setUnknownVersionNodeCount(unknownNodes)
    setKnownVersionNodeCount(sum)
    const myChart = echarts.init(chartRef.current)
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
          name: 'Version',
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
    <div className={styles.version}>
      <div className={styles.headerBar}>
        <p className={styles.headerBarTitle}>
          Nodes by Version <span>(Excluded {unknownVersionNodeCount} version unknown nodes)</span>
        </p>
        <Popover
          placement="bottom"
          contentStyle={{ backgroundColor: '#23262f', border: 'none', maxWidth: 360 }}
          trigger={<HelpCircle size={18} className={styles.helpIcon} />}
        >
          <div>
            <div className={popoverStyles.unknownNodesTitle}>
              Version unknown nodes: <span>{unknownVersionNodeCount}</span>
            </div>
            <div className={popoverStyles.unknownNodesTitle}>
              Version known nodes: <span>{knownVersionNodeCount}</span>
            </div>
            <div className={popoverStyles.unknownNodesContent}>
              <a
                target="_blank"
                rel="noreferrer"
                href="https://github.com/cryptape/ckb-node-probe-frontend/blob/main/public/Why%20we%20can%20not%20detect%20some%20node%E2%80%99s%20exact%20version.md"
              >
                Why a node&rsquo;s version can be undetectable ?
              </a>
            </div>
          </div>
        </Popover>
      </div>
      <div ref={chartRef} id="versionGraph" className={styles.versionGraph} />
      <div className={styles.footerLabel}># of nodes</div>
    </div>
  )
}

export default Version
