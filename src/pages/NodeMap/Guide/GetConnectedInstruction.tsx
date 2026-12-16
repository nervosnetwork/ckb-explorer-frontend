import { BreadCrumbs, CodeBlock, H1, MarginContainer, Tips, TipsArea } from './components'
import styles from './guides.module.scss'

const GetConnectedInstruction = () => (
  <div className={styles.guideWrapper}>
    <BreadCrumbs title="How to Get Your Node on the Map" />
    <div className={styles.guideContent}>
      <MarginContainer top="3.06" />

      <H1>Become Discoverable by CKB Node Probe</H1>
      <MarginContainer top="2" />

      <Tips>
        Make sure your internet connection and firewall settings allow for external connections to your node. We
        strongly recommend using{' '}
        <a href="https://github.com/nervosnetwork/ckb/releases/tag/v0.202.0" target="_blank" rel="noreferrer">
          CKB v0.202.0
        </a>{' '}
        or later to take advantage of the <code>HolePunching</code> protocol. This improves node discoverability —
        especially if your node is running behind{' '}
        <a href="https://en.wikipedia.org/wiki/Network_address_translation" target="_blank" rel="noreferrer">
          NAT
        </a>
        . We&apos;ll walk you through how to confirm this setting in <strong>Step 3</strong> of the instructions.
      </Tips>

      <MarginContainer top="2.5" />

      <h2>Step 1: Locate CKB folder</h2>
      <MarginContainer top="0.5" />
      <hr />
      <h4>For Neuron</h4>
      <p>
        In the Neuron wallet, go to <strong>Settings</strong> -&gt; <strong>Data</strong> -&gt;{' '}
        <strong>CKB Node Config &amp; Storage</strong>
      </p>

      <h4>For CKB mainnet node</h4>
      <p>Find the installation folder of your CKB mainnet node.</p>

      <MarginContainer top="2.5" />

      <h2>Step 2: Pause your node</h2>

      <MarginContainer top="0.5" />
      <hr />
      <h4>For Neuron</h4>
      <p>Completely close the Neuron wallet. Ensure it&apos;s not running in the background.</p>

      <h4>For CKB mainnet node</h4>
      <p>Pause the running node.</p>

      <MarginContainer top="2.5" />

      <h2>Step 3: Configure `ckb.toml` file</h2>

      <MarginContainer top="0.5" />
      <hr />
      <MarginContainer top="0.5" />

      <p>
        1. In the CKB folder(from step 1), locate and open the <code>ckb.toml</code> file.
      </p>
      <MarginContainer top="0.5" />

      <p>
        2. Scroll down to the <strong>[network]</strong> section, add the following bootnode entry:
      </p>
      <CodeBlock className="language-bash">{String.raw`# Observer
"/dns4/nodeprobe.ckb.guide/tcp/8124/p2p/QmPHzhEzekyjB14eQsnsVRxmymtYmAyntcfJgVYRiUq4Lb",`}</CodeBlock>
      <MarginContainer top="0.5" />

      <p>
        3. Review and edit the bootnodes list, keeping a maximum of <strong>3</strong> closest to your location.
        Here&apos;s an example:
      </p>
      <MarginContainer top="0.5" />
      <img src="/nodes-map/network.png" alt="network" className={styles.guideConfigImage} />

      <p>
        4. Scroll down to <strong>whitelist_peers</strong>, remove the <strong>#</strong> in front, and add the same
        bootnode entry:
      </p>
      <CodeBlock className="language-bash">{String.raw`"/dns4/nodeprobe.ckb.guide/tcp/8124/p2p/QmPHzhEzekyjB14eQsnsVRxmymtYmAyntcfJgVYRiUq4Lb"`}</CodeBlock>
      <img src="/nodes-map/whitelist.png" alt="whitelist" className={styles.guideConfigImage} />

      <p>
        5. Scroll down to <strong>max_outbound_peers</strong> and change its value to <strong>20</strong>.
      </p>
      <img src="/nodes-map/maxpeer.png" alt="maxpeer" className={styles.guideConfigImage} />

      <p>
        6. Scroll down to <strong>support_protocols</strong> and make sure the <code>HolePunching</code> protocol is
        included in the list.
      </p>
      <img src="/nodes-map/holepunching.png" alt="holepunching" className={styles.guideConfigImage} />

      <p>
        The <code>HolePunching</code> protocol helps nodes behind{' '}
        <a href="https://en.wikipedia.org/wiki/Network_address_translation" target="_blank" rel="noreferrer">
          NAT
        </a>{' '}
        become publicly accessible — significantly improving peer connectivity.
      </p>

      <ul>
        <li>
          No manual configuration is needed if you initialized your config with{' '}
          <a href="https://github.com/nervosnetwork/ckb/releases/tag/v0.202.0" target="_blank" rel="noreferrer">
            <strong>CKB v0.202.0 or later</strong>
          </a>{' '}
          — the <code>HolePunching</code> protocol is already included by default in the <code>support_protocols</code>{' '}
          list.
        </li>
        <li>
          If you&apos;re upgrading from an older version, make sure your <code>ckb.toml</code> includes{' '}
          <code>HolePunching</code> in the <code>support_protocols</code> list after replacing your binary.
        </li>
      </ul>

      <p>
        7. Save your changes to the <strong>ckb.toml</strong> file.
      </p>

      <MarginContainer top="2.5" />

      <h2>Step 4: Delete `peer_store` folder</h2>

      <MarginContainer top="0.5" />
      <hr />
      <p>
        Within the same CKB folder, navigate to <strong>data</strong> -&gt; <strong>network</strong> and delete the{' '}
        <code>peer_store</code> folder.
      </p>

      <MarginContainer top="2.5" />

      <h2>Step 5: Restart your CKB node</h2>

      <MarginContainer top="0.5" />
      <hr />
      <p>
        Re-open the Neuron wallet or reactivate your CKB node to apply the new configurations and ensure your node
        becomes discoverable by the CKB Node Probe.
      </p>

      <MarginContainer top="2" />

      <TipsArea>
        If you&apos;re on a VPN, your node will show up on the map where your VPN is, not your actual location.
      </TipsArea>

      <MarginContainer top="4" />

      <h2>Verification</h2>

      <MarginContainer top="0.5" />
      <p>
        To verify the connection to the observer node, paste following command in your web browser&apos;s address bar
        and hit enter:
      </p>
      <CodeBlock className="language-html">{String.raw`data:text/html,
<script>
  fetch("http://127.0.0.1:8114", {method: "POST", headers:{"Content-Type": "application/json"}, body: '{"id":0,"jsonrpc":"2.0","method":"get_peers","params":[]}'}).then(response => response.json()).then(response => document.write(JSON.stringify(response)));
</script>`}</CodeBlock>
      <MarginContainer top="1.5" />

      <p>
        Check whether <code>QmPHzhEzekyjB14eQsnsVRxmymtYmAyntcfJgVYRiUq4Lb</code> is one of your peer nodes.
      </p>

      <MarginContainer top="2.5" />

      <h2>Support</h2>

      <MarginContainer top="0.5" />
      <p>
        If you encounter any issues or need further assistance, don&apos;t hesitate to reach out at{' '}
        <a href="mailto:ckb-node-probe@cryptape.com">ckb-node-probe@cryptape.com</a>.
      </p>

      <MarginContainer bottom="3" />
    </div>
  </div>
)

export default GetConnectedInstruction
