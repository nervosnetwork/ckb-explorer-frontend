import { HelpCircle } from 'lucide-react'
import Popover from '../../../components/Popover'
import popoverStyles from '../popover.module.scss'
import styles from './index.module.scss'

interface OnlineNodeProps {
  nodes: number
}

const OnlineNode = ({ nodes }: OnlineNodeProps) => (
  <div className={styles.onlineNode}>
    <h1>{nodes}</h1>
    <div className={styles.onlineNodeLabel}>
      CKB Nodes Online
      <Popover
        placement="bottom"
        contentStyle={{ backgroundColor: '#23262f', border: 'none', maxWidth: 620 }}
        trigger={<HelpCircle size={18} className={styles.helpIcon} />}
      >
        <div className={popoverStyles.markdownWrapper}>
          <div className={popoverStyles.markdownHLine} />
          <div className={popoverStyles.markdownContentContainer}>
            <div className={popoverStyles.tipsHeader}>
              <img src="/nodes-map/explain.png" alt="explain-icon" />
              Network Probing for Connectable Full Nodes
            </div>
            <div className={popoverStyles.markdownText}>
              <div className={popoverStyles.textItem}>Our network thrives on connectivity and decentralization!</div>
              <div className={popoverStyles.textItem}>
                <span>Probing &amp; Connecting: </span>
                <p>
                  {' '}
                  - We probe nodes for connectivity through{' '}
                  <a href="https://github.com/code-monad/ckb-discovery" target="_blank" rel="noreferrer">
                    message discovery protocol
                  </a>
                  .
                </p>
                <p> - Nodes that successfully connect and are active earn their place on the map.</p>
              </div>
              <div className={popoverStyles.textItem}>
                <span>Criteria for Counting: </span>
                <p>
                  {' '}
                  - Full Nodes supporting{' '}
                  <a
                    href="https://github.com/nervosnetwork/ckb/blob/develop/network/src/protocols/support_protocols.rs#L18"
                    target="_blank"
                    rel="noreferrer"
                  >
                    discovery, identify, relay, and sync protocols
                  </a>
                  .
                </p>
                <p> - Full Nodes reported as reachable by at least four other nodes.</p>
                <p> - Well-synced and actively validating transactions and blocks.</p>
              </div>
              <div className={popoverStyles.textItem}>
                Nodes meeting these criteria are visible on the map for at least <span>4 epochs</span>.
              </div>
            </div>
          </div>
        </div>
        <a href="https://docs.nervos.org/docs/basics/guides/mainnet/" target="_blank" rel="noreferrer">
          Run CKB
        </a>
      </Popover>
    </div>
  </div>
)

export default OnlineNode
