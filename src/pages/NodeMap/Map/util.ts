/* eslint-disable no-underscore-dangle */
// The plugins extend window.L, so Leaflet must initialize first in this route.
import 'leaflet'
import 'leaflet.heat'
import 'leaflet.fullscreen'
import type { NodePeer } from '../types'

declare global {
  interface Window {
    _map: any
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

  const createElement = (tag: string, className: string, text?: string) => {
    const el = document.createElement(tag)
    el.className = className
    if (text !== undefined) el.textContent = text
    return el
  }

  const popupEl = createElement('div', 'node-info-popup')
  const closeButton = createElement('button', 'popup-close-btn', '×') as HTMLButtonElement
  closeButton.type = 'button'
  closeButton.setAttribute('aria-label', 'Close')
  closeButton.addEventListener('click', () => map.closePopup())
  popupEl.appendChild(closeButton)

  const idSection = createElement('div', 'node-id-section')
  idSection.appendChild(createElement('div', 'field-label', 'NODE ID'))
  idSection.appendChild(createElement('div', 'node-id-value', String(nodeInfo.id ?? '')))
  popupEl.appendChild(idSection)

  const details = createElement('div', 'node-details')
  const versionItem = createElement('div', 'detail-item')
  versionItem.appendChild(createElement('div', 'field-label', 'VERSION'))
  versionItem.appendChild(
    createElement('div', 'version-value', String(nodeInfo.version_short || nodeInfo.version || '')),
  )
  const locationItem = createElement('div', 'detail-item')
  locationItem.appendChild(createElement('div', 'field-label', 'LOCATION'))
  locationItem.appendChild(createElement('div', 'location-value', `${nodeInfo.city ?? ''}, ${nodeInfo.country ?? ''}`))
  details.appendChild(versionItem)
  details.appendChild(locationItem)
  popupEl.appendChild(details)

  marker
    .bindPopup(popupEl, {
      closeButton: false,
      autoPan: false,
      className: 'right-side-popup',
      offset: [20, 0],
    })
    .openPopup()

  marker.on('popupclose', () => {
    if (map.hasLayer(marker)) map.removeLayer(marker)
    if (onClose) onClose()
    window.history.pushState(null, '', window.location.pathname)
  })

  map.setView([nodeInfo.latitude, nodeInfo.longitude], 6)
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
    }).setView([0, 0], 2)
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
