import { BreadCrumbs, CodeBlock, GetRequestInfo, H1, MarginContainer, Tips } from './components'
import styles from './guides.module.scss'

const FindNode = () => (
  <div className={styles.guideWrapper}>
    <BreadCrumbs title="How to Find Your CKB Node ID" />
    <div className={styles.guideContent}>
      <MarginContainer top="3.06" />

      <H1>Find Your CKB Node ID</H1>
      <MarginContainer top="2" />

      <Tips>
        This guide will help you find your CKB Node ID when your <strong>CKB node or Neuron is up and running</strong>.
      </Tips>

      <MarginContainer top="2.5" />

      <p>
        If you have changed the default RPC address <code>http://localhost:8114/</code> in your CKB{' '}
        <a href="#extra-check-your-node-configuration">node configuration</a>, make sure to replace it in the methods
        below.
      </p>

      <MarginContainer top="2.5" />

      <h3>Method 1:</h3>

      <MarginContainer top="0.5" />

      <p>Make sure your node is up and running before you proceed</p>

      <MarginContainer top="1" />

      <GetRequestInfo />

      <MarginContainer top="1.5" />

      <h3>Method 2:</h3>

      <MarginContainer top="0.5" />

      <p>In the address bar of your browser, paste in the below text, and hit enter:</p>
      <CodeBlock className="language-html">{String.raw`data:text/html,
<script>
  fetch("http://127.0.0.1:8114", {method: "POST", headers:{"Content-Type": "application/json"},
        body: '{"id":0,"jsonrpc":"2.0","method":"local_node_info","params":[]}'})
  .then(response => response.json()).then(response => document.write(JSON.stringify(response)));
</script>`}</CodeBlock>

      <MarginContainer top="1.5" />

      <h3>Method 3:</h3>

      <MarginContainer top="0.5" />

      <p>
        In a new Terminal (on MacOS/Linux) or Command Prompt (on Windows) window, send an{' '}
        <a
          href="https://github.com/nervosnetwork/ckb/tree/develop/rpc#method-local_node_info"
          target="_blank"
          rel="noreferrer"
        >
          RPC request
        </a>{' '}
        to your node to retrieve its ID. This ID uniquely identifies your node in the network.
      </p>

      <MarginContainer top="1.5" />

      <details>
        <summary>For MacOS and Linux:</summary>
        <CodeBlock className="language-bash">{String.raw`curl -X "POST" "http://localhost:8114/" \
        -H 'Content-Type: application/json' \
        -d $'{
        "id": 2,
        "jsonrpc": "2.0",
        "method": "local_node_info",
        "params": []
}'`}</CodeBlock>
      </details>

      <MarginContainer top="1.5" />

      <details>
        <summary>For Windows:</summary>
        <CodeBlock className="language-bash">{String.raw`    curl -X POST -H "Content-Type: application/json"
        -d
            "{"id": 2, "jsonrpc": "2.0", "method": "local_node_info", "params": []}"
        http://localhost:8114 | powershell -command "
        $json = $input | ConvertFrom-Json;
        $result = $json.result;
        $result | ConvertTo-Json;
        $result | ConvertTo-Json | Set-Clipboard; $result"`}</CodeBlock>
      </details>

      <MarginContainer top="1.5" />

      <MarginContainer top="2.5" />

      <h2>Interpret the Response</h2>

      <MarginContainer top="0.5" />

      <hr />

      <MarginContainer top="1" />

      <p>
        After sending the request, the terminal will display a response containing detailed information about your CKB
        node.
      </p>

      <MarginContainer top="1" />

      <p>The response should look something like this:</p>

      <MarginContainer top="1" />

      <CodeBlock className="language-javascript">{String.raw`{
    "jsonrpc": "2.0",
    "result": {
        "active": true,
        "addresses": [
            {
                "address": "/ip4/0.0.0.0/tcp/8115",
                "score": "0x1"
            }
        ],
        "connections": "0x8",
        "node_id": "QmdRWNKZ8EVJxhrDusbyYoYaGCQdStB4fSDotis7czUs",
        "protocols": [
          //...
        ],
        "version": "0.110.0 (0679b11 2023-05-16)"
    },
    "id": 2
}`}</CodeBlock>

      <MarginContainer top="1.5" />

      <p>
        In this response, the <code>node_id</code> field provides your Node ID. In this example, the Node ID is{' '}
        <code>QmdRWNKZ8EVJxhrDusbyYoYaGCQdStB4fSDotis7czUs</code>. You can either note down the Node ID or keep the
        entire output.
      </p>

      <MarginContainer top="4" />

      <H1 id="extra-check-your-node-configuration">
        <span className={styles.extraLabel}>Extra:</span> Check Your Node Configuration
      </H1>

      <MarginContainer top="1.5" />

      <Tips>If you&apos;re unsure about your RPC address, follow the steps below to verify it:</Tips>

      <MarginContainer top="1.5" />

      <h3>For Neuron:</h3>

      <MarginContainer top="0.5" />

      <p>Check your RPC address under Settings -&gt; Network</p>

      <MarginContainer top="2" />

      <h3>For CKB mainnet node:</h3>

      <MarginContainer top="1" />

      <h2>Step 1: Access your CKB Node directory</h2>

      <MarginContainer top="0.5" />

      <hr />

      <MarginContainer top="1" />

      <p>
        Open a new Terminal (on MacOS/Linux) or Command Prompt (on Windows) window and navigate to your CKB node
        directory. Below is an example; you&apos;ll need to replace the path after <code>cd</code> with your actual
        pathname:
      </p>

      <MarginContainer top="1" />

      <CodeBlock className="language-bash">{String.raw`cd <Your Node Path Name>`}</CodeBlock>

      <MarginContainer top="1.5" />

      <details>
        <summary>For MacOS</summary>
        <CodeBlock className="language-bash">{String.raw`    cd /Users/[UserName]/Documents/ckb_v0.108.1_aarch64-apple-darwin`}</CodeBlock>
      </details>

      <MarginContainer top="1.5" />

      <details>
        <summary>For Linux:</summary>
        <CodeBlock className="language-bash">{String.raw`    # Here we assume you download ckb from our Github's release page and untar-ed it directly
    # possible previous steps:
    # cd ~/Downloads && \
    # wget https://github.com/nervosnetwork/ckb/releases/download/v0.111.0-rc8/ckb_v0.111.0-rc8_x86_64-unknown-linux-gnu.tar.gz && \
    # tar -xvf ckb_v0.111.0-rc8_x86_64-unknown-linux-gnu.tar.gz
    cd ~/Downloads/ckb_v0.111.0-rc8_x86_64-unknown-linux-gnu`}</CodeBlock>
      </details>

      <MarginContainer top="1.5" />

      <details>
        <summary>For Windows:</summary>
        <CodeBlock className="language-bash">{String.raw`    cd C:\ckb\ckb_v0.104.1_x86_64-pc-windows-msvc`}</CodeBlock>
      </details>

      <MarginContainer top="2.5" />

      <h2>Step 2: Locate Your `ckb.toml` Configuration File</h2>

      <MarginContainer top="0.5" />

      <hr />

      <p>
        In your CKB node directory, there is a file called <code>ckb.toml</code> that stores the node configuration.
        Open it using the following command:
      </p>

      <MarginContainer top="1" />

      <CodeBlock className="language-bash">{String.raw`vi ckb.toml`}</CodeBlock>

      <MarginContainer top="2.5" />

      <h2>Step 3: Find the RPC Listening Address</h2>

      <MarginContainer top="1" />

      <hr />

      <MarginContainer top="1" />

      <p>
        Within the <code>ckb.toml</code> file, find the <code>listening_address</code> under the <code>[rpc]</code>{' '}
        section. This is the address your node uses to listen for RPC requests.
      </p>

      <p>For example, if you see:</p>

      <MarginContainer top="1" />

      <CodeBlock className="language-bash">{String.raw`listen_address = "127.0.0.1:8114"`}</CodeBlock>

      <MarginContainer top="1.5" />

      <p>
        This means your node is listening for RPC requests at <code>http://localhost:8114/</code>. Make sure to use this
        address while retrieving your Node ID.
      </p>

      <MarginContainer bottom="3" />
    </div>
  </div>
)

export default FindNode
