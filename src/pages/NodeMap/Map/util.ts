/* eslint-disable no-underscore-dangle */
import type { NodePeer } from '../types'
import { isMobileDevice } from '../utils'

declare global {
  interface Window {
    _map: any
    _closeNodePopup?: () => void
    L: any
  }
}

export function renderMapWithMarker(nodeInfo: any, onClose?: () => void) {
  const { L } = window
  const map = window._map

  if (!map) return

  const searchMarkers = document.querySelectorAll('.search-node-marker')
  searchMarkers.forEach(marker => marker.remove())

  map.eachLayer((layer: any) => {
    if (layer._popup && layer._popup._isOpen) {
      map.removeLayer(layer)
    }
  })

  const searchIcon = L.divIcon({
    html: `<div class="search-node-marker">
      <div class="marker-inner"></div>
    </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    className: '',
  })
  const marker = L.marker([nodeInfo.latitude, nodeInfo.longitude], { icon: searchIcon }).addTo(map)

  const popupContent = `
    <div class="node-info-popup">
      <span class="popup-close-btn" onclick="window._closeNodePopup()">×</span>
      <div class="node-id-section">
        <div class="field-label">NODE ID</div>
        <div class="node-id-value">${nodeInfo.id}</div>
      </div>
      <div class="node-details">
        <div class="detail-item">
          <div class="field-label">VERSION</div>
          <div class="version-value">${nodeInfo.version_short || nodeInfo.version}</div>
        </div>
        <div class="detail-item">
          <div class="field-label">LOCATION</div>
          <div class="location-value">${nodeInfo.city}, ${nodeInfo.country}</div>
        </div>
      </div>
    </div>
  `

  window._closeNodePopup = () => {
    map.closePopup()
    map.removeLayer(marker)
    if (onClose) onClose()
    window.history.pushState(null, '', window.location.pathname)
  }

  marker
    .bindPopup(popupContent, {
      closeButton: false,
      autoPan: false,
      className: 'right-side-popup',
      offset: [20, 0],
    })
    .openPopup()

  marker.on('popupclose', () => {
    map.removeLayer(marker)
    if (onClose) onClose()
  })

  map.setView([nodeInfo.latitude, nodeInfo.longitude], 6)

  if (!document.getElementById('perfect-popup-styles')) {
    const style = document.createElement('style')
    style.id = 'perfect-popup-styles'
    style.innerHTML = `
      .search-node-marker {
        background: linear-gradient(135deg, #0FF082 0%, #6CE37C 100%);
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 3px solid #FFFFFF;
        box-shadow: 0 4px 12px rgba(15, 240, 130, 0.4), 0 0 0 8px rgba(15, 240, 130, 0.1);
        animation: pulse 2s infinite;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .marker-inner {
        width: 8px;
        height: 8px;
        background: white;
        border-radius: 50%;
        box-shadow: 0 0 4px rgba(0,0,0,0.3);
      }

      @keyframes pulse {
        0% {
          box-shadow: 0 4px 12px rgba(15, 240, 130, 0.4), 0 0 0 8px rgba(15, 240, 130, 0.1);
        }
        50% {
          box-shadow: 0 4px 16px rgba(15, 240, 130, 0.6), 0 0 0 12px rgba(15, 240, 130, 0.2);
        }
        100% {
          box-shadow: 0 4px 12px rgba(15, 240, 130, 0.4), 0 0 0 8px rgba(15, 240, 130, 0.1);
        }
      }

      .leaflet-popup-content {
        margin: 0 !important;
      }

      .right-side-popup {
        z-index: 10000 !important;
      }

      .right-side-popup .leaflet-popup-content-wrapper {
        background: transparent !important;
        padding: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        margin: 0 !important;
      }

      .right-side-popup .leaflet-popup-content {
        margin: 0 !important;
        width: auto !important;
      }

      .right-side-popup .leaflet-popup-tip-container {
        display: none !important;
      }

      .right-side-popup .leaflet-popup-tip {
        display: none !important;
      }

      .node-info-popup {
        width: 430px;
        font-family: 'Cascadia Mono', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
        background: #2E3038;
        border-radius: 16px;
        color: white;
        box-shadow: 0 12px 48px rgba(0,0,0,0.4);
        overflow: hidden;
        position: relative;
        border: 1px solid #565A6A;
      }

      .node-id-section {
        padding: 16px 20px 12px 20px;
      }

      .field-label {
        font-size: 11px;
        color: #6CE37C;
        margin-bottom: 6px;
        text-transform: uppercase;
        letter-spacing: 1px;
        font-weight: 600;
      }

      .node-id-value {
        font-size: 13px;
        font-family: 'Cascadia Mono', monospace;
        background: #131417;
        padding: 12px 16px;
        border-radius: 10px;
        word-break: break-all;
        border: 1px solid #565A6A;
        backdrop-filter: blur(10px);
        box-shadow: inset 0 1px 3px rgba(0,0,0,0.1);
      }

      .node-details {
        display: flex;
        gap: 20px;
        padding: 12px 20px 20px 20px;
      }

      .detail-item {
        flex: 1;
      }

      .version-value {
        font-size: 16px;
        font-weight: 700;
        color: #0FF082;
        margin-top: 4px;
        text-shadow: 0 0 8px rgba(15, 240, 130, 0.3);
      }

      .location-value {
        font-size: 16px;
        font-weight: 600;
        margin-top: 4px;
        color: rgba(255,255,255,0.95);
      }

      .popup-close-btn {
        position: absolute;
        top: 16px;
        right: 20px;
        font-size: 20px;
        color: #565A6A;
        cursor: pointer;
        line-height: 1;
        transition: color 0.2s ease;
        z-index: 10;
      }

      .popup-close-btn:hover {
        color: #0FF082;
      }
    `
    document.head.appendChild(style)
  }
}

export function renderMapGraph(data: NodePeer[]) {
  const container = 'mapGraph'
  if (!document.getElementById(container)) return
  const { L } = window
  const _window = window

  let map: any
  if (_window._map) map = _window._map
  else {
    map = L.map(container, {
      maxBounds: [
        [-90, -180],
        [90, 180],
      ],
    }).setView([0, 0], isMobileDevice() ? 1 : 2)
    _window._map = map
    const addEsriTiles = () => {
      map._isEsriTiles = true
      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        {
          minZoom: 2,
          maxZoom: 16,
          attribution: 'Tiles &copy; Esri',
        },
      ).addTo(map)
      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        {
          minZoom: 2,
          maxZoom: 16,
        },
      ).addTo(map)
    }

    const cartoKey = process.env.REACT_APP_CARTO_API_KEY
    if (cartoKey) {
      const cartoLayer = L.tileLayer(
        `https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${encodeURIComponent(cartoKey)}`,
        {
          minZoom: 2,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        },
      ).addTo(map)
      cartoLayer.on('tileerror', () => {
        if (map._isEsriTiles) return
        map.removeLayer(cartoLayer)
        addEsriTiles()
      })
    } else {
      addEsriTiles()
    }
  }

  if (!data.length) return

  document
    .querySelectorAll('.leaflet-control-zoom,.leaflet-control-zoom-fullscreen,.move-control')
    .forEach(target => target.remove())
  document.querySelector('.leaflet-heatmap-layer')?.remove()
  const markerTarget = document.querySelector('.leaflet-marker-pane')
  if (markerTarget) markerTarget.innerHTML = ''

  map.removeControl(L.control.zoom())
  map.removeControl(L.control.fullscreen())
  map.addControl(L.control.zoom({ position: 'bottomright' }))
  map.addControl(L.control.fullscreen({ position: 'topright' }))

  const validNodes = data.filter(
    ({ latitude, longitude }) =>
      latitude != null && longitude != null && !Number.isNaN(latitude) && !Number.isNaN(longitude),
  )
  const heatMapData: object[] = validNodes.map(({ latitude, longitude }) => [latitude, longitude, 5000])
  L.heatLayer(heatMapData, { radius: 15 }).addTo(map)

  const countLayer = L.layerGroup().addTo(map)
  const renderNodeCounts = () => {
    countLayer.clearLayers()
    const zoom = map.getZoom()
    if (zoom < 3) return
    const cellSize = Math.max(0.05, 60 / 2 ** zoom)
    const clusters = new Map<
      string,
      { count: number; latSum: number; lngSum: number; points: { lat: number; lng: number }[] }
    >()

    validNodes.forEach(({ latitude, longitude }) => {
      const key = `${Math.floor(latitude / cellSize)}:${Math.floor(longitude / cellSize)}`
      const cluster = clusters.get(key)
      if (cluster) {
        cluster.count += 1
        cluster.latSum += latitude
        cluster.lngSum += longitude
        cluster.points.push({ lat: latitude, lng: longitude })
      } else {
        clusters.set(key, {
          count: 1,
          latSum: latitude,
          lngSum: longitude,
          points: [{ lat: latitude, lng: longitude }],
        })
      }
    })

    clusters.forEach(cluster => {
      const { count } = cluster
      if (count < 2 && zoom < 9) return
      const centerLat = cluster.latSum / count
      const centerLng = cluster.lngSum / count
      let anchor = cluster.points[0]
      let minDist = Number.POSITIVE_INFINITY
      cluster.points.forEach(point => {
        const dLat = point.lat - centerLat
        const dLng = point.lng - centerLng
        const dist = dLat * dLat + dLng * dLng
        if (dist < minDist) {
          minDist = dist
          anchor = point
        }
      })
      const size = Math.min(34, 18 + Math.sqrt(count) * 1.6)
      const fontSize = count >= 100 ? 9 : 10
      const icon = L.divIcon({
        html: `<div class="node-count-marker" title="${count} nodes in this area" style="min-width:${size}px;height:${size}px;font-size:${fontSize}px">${count}</div>`,
        className: '',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      })
      L.marker([anchor.lat, anchor.lng], {
        icon,
        interactive: false,
        zIndexOffset: 600,
      }).addTo(countLayer)
    })
  }

  if (map._nodeCountHandler) map.off('zoomend', map._nodeCountHandler)
  map._nodeCountHandler = renderNodeCounts
  map.on('zoomend', renderNodeCounts)
  renderNodeCounts()
}
