/* eslint-disable no-underscore-dangle */
import { useEffect, useRef, useState } from 'react'
import { Link } from '../../../components/Link'
import { fetchPeerStatus } from '../api'
import type { NodePeer } from '../types'
import { renderMapGraph, renderMapWithMarker } from './util'
import Quote from '../Quote'
import styles from './index.module.scss'

interface MapProps {
  data: NodePeer[]
}

const Map = ({ data }: MapProps) => {
  const [inputValue, setInputValue] = useState<string>('')
  const [nodeId, setNodeId] = useState<string>('')
  const [errorType, setErrorType] = useState<number>(-1)
  const [pendingStatus, setPendingStatus] = useState<boolean>(false)
  const searchedNodeIdRef = useRef<string>('')

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value)
  }

  const copyNodeIdToClipboard = () => {
    navigator.clipboard.writeText(nodeId).catch(err => {
      console.error('Failed to copy NodeId:', err)
    })
  }

  const handleButtonClick = () => {
    setPendingStatus(true)
    fetch('http://127.0.0.1:8114', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"id":0,"jsonrpc":"2.0","method":"local_node_info","params":[]}',
    })
      .then(response => response.json())
      .then(response => {
        if (response && response.result && response.result.node_id) {
          setNodeId(response.result.node_id)
          setErrorType(2)
          setInputValue(response.result.node_id)
          setPendingStatus(false)
        } else {
          setPendingStatus(false)
          setErrorType(3)
        }
      })
      .catch(error => {
        setPendingStatus(false)
        console.error('Error fetching node info:', error)
        setErrorType(3)
      })
  }

  const getInMap = async (nodeIdToSearch?: string) => {
    const searchNodeId = (nodeIdToSearch || inputValue).trim()
    if (!searchNodeId) {
      setErrorType(1)
      return
    }
    setPendingStatus(true)
    try {
      const nodeInMap = await fetchPeerStatus(searchNodeId)
      if (nodeInMap && nodeInMap.in_map && nodeInMap.info) {
        if (nodeInMap.info.latitude != null && nodeInMap.info.longitude != null) {
          const nodeInfo = {
            ...nodeInMap.info,
            id: nodeInMap.peer_id ?? nodeInMap.info.id,
          }
          const params = new URLSearchParams(window.location.search)
          params.set('nodeId', nodeInMap.peer_id ?? searchNodeId)
          window.history.pushState(null, '', `?${params.toString()}`)
          setErrorType(-1)

          renderMapWithMarker(nodeInfo, () => {
            window.history.pushState(null, '', window.location.pathname)
            setInputValue('')
          })
        } else {
          setErrorType(1)
        }
      } else {
        setErrorType(1)
      }
    } catch (error) {
      console.error('Error checking node status:', error)
      setErrorType(1)
    } finally {
      setPendingStatus(false)
    }
  }

  const renderPopup = () => {
    switch (errorType) {
      case 0:
        return (
          <div className={styles.popup}>
            <img width={20} height={26} src="/nodes-map/lightOpen.svg" alt="light-open" />
            <span>
              &nbsp;
              <br />
              Your node is connectable and visible on the network！
              <br /> Map location is approximated based on IP address :) <br /> &nbsp;
            </span>
            <img
              width={18}
              height={18}
              src="/nodes-map/close.svg"
              alt="close"
              onClick={() => {
                setErrorType(-1)
                window.history.pushState(null, '', window.location.pathname)
              }}
            />
          </div>
        )
      case 1:
        return (
          <div className={styles.popup}>
            <img width={20} height={26} src="/nodes-map/lightClose.svg" alt="light-close" />
            <span>
              Your node isn&apos;t currently visible,
              <Link to="/nodes-map/get-connected-instruction">let&apos;s connect!</Link>
            </span>
            <img
              width={18}
              height={18}
              src="/nodes-map/close.svg"
              alt="close"
              onClick={() => {
                setErrorType(-1)
                window.history.pushState(null, '', window.location.pathname)
              }}
            />
          </div>
        )
      case 2:
        return (
          <div className={styles.popup}>
            <div className={styles.nodeIdInfo}>
              <span>
                Node ID: <span>{nodeId}</span>
              </span>
              <img
                width={20}
                height={26}
                src="/nodes-map/copy.svg"
                alt="copy"
                onClick={() => copyNodeIdToClipboard()}
              />
            </div>
            <img
              width={18}
              height={18}
              src="/nodes-map/close.svg"
              alt="close"
              onClick={() => {
                setErrorType(-1)
                window.history.pushState(null, '', window.location.pathname)
              }}
            />
          </div>
        )
      case 3:
        return (
          <div className={styles.popup}>
            <div className={styles.noNodeIdErrorInfo}>
              <div>Make sure your node is running and try again.</div>
              <div className={styles.mt10}>
                If the issue persists,{' '}
                <Link to="/nodes-map/find-node"> Check out other ways to find your Node ID.</Link>
              </div>
            </div>
            <img
              width={18}
              height={18}
              src="/nodes-map/close.svg"
              alt="close"
              onClick={() => {
                setErrorType(-1)
                window.history.pushState(null, '', window.location.pathname)
              }}
            />
          </div>
        )
      default:
        return null
    }
  }

  useEffect(() => {
    if (!data.length) return undefined
    const nodeIdFromUrl = new URLSearchParams(window.location.search).get('nodeId')
    if (nodeIdFromUrl && searchedNodeIdRef.current !== nodeIdFromUrl) {
      searchedNodeIdRef.current = nodeIdFromUrl
      setInputValue(nodeIdFromUrl)
      const timer = setTimeout(() => {
        getInMap(nodeIdFromUrl)
      }, 1000)
      return () => clearTimeout(timer)
    }
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  useEffect(() => {
    renderMapGraph(data)
    return () => {
      if (window._map) {
        window._map.remove()
        window._map = null
      }
    }
  }, [data])

  return (
    <>
      <div className={styles.mapGraphCt}>
        <div id="mapGraph" className={styles.mapGraph}>
          {renderPopup()}
        </div>

        <div className={styles.searchNodeContainer}>
          <div className={styles.inputSearchNodeID}>
            <div onClick={() => getInMap()}>
              <img src="/nodes-map/search.svg" alt="search" width={44} height={44} />
            </div>
            <input
              placeholder="enter Node ID to check visibility"
              value={inputValue}
              type="text"
              onChange={handleInputChange}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  getInMap()
                }
              }}
            />
          </div>
          <div onClick={handleButtonClick} className={styles.searchButton}>
            {pendingStatus ? 'Checking...' : 'Get My Node ID'}
          </div>
        </div>
      </div>
      <Quote />
    </>
  )
}

export default Map
