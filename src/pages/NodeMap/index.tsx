import 'leaflet/dist/leaflet.css'
import 'leaflet.fullscreen/Control.FullScreen.css'
import { useEffect, useState } from 'react'
import { Link } from '../../components/Link'
import { fetchPeers, getNetworkType } from './api'
import type { NodePeer } from './types'
import OnlineNode from './OnlineNode'
import Map from './Map'
import Country from './Country'
import Version from './Version'
import styles from './index.module.scss'
import './nodeMap.scss'

const NodeMap = () => {
  const [data, setData] = useState<NodePeer[]>([])

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const result = await fetchPeers(getNetworkType())
      if (!cancelled) {
        setData(result)
      }
    }

    load().catch(error => {
      console.error('Failed to load node probe data:', error)
    })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="nodeMapPage">
      <div className="ckbContainer">
        <OnlineNode nodes={data.length} />
        <p className={styles.connectHint}>
          Want your node on the map? <Link to="/nodes-map/get-connected-instruction">How to get connected</Link>
        </p>
        <Map data={data} />
        <div className={styles.group}>
          <div className={styles.chartWrapper}>
            <Country data={data} />
          </div>
          <div className={styles.chartWrapper}>
            <Version data={data} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default NodeMap
