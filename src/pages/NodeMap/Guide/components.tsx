import { ChangeEvent, FC, ReactNode, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import { Link } from '../../../components/Link'
import styles from './guides.module.scss'

export const H1 = ({ children, id }: { children: ReactNode; id?: string }) => (
  <h1 id={id} className={styles.h1}>
    {children}
  </h1>
)

export const MarginContainer = ({
  top = 0,
  right = 0,
  bottom = 0,
  left = 0,
  children,
}: {
  top?: number | string
  right?: number | string
  bottom?: number | string
  left?: number | string
  children?: ReactNode
}) => (
  <div
    style={{
      marginTop: `${top}rem`,
      marginRight: `${right}rem`,
      marginBottom: `${bottom}rem`,
      marginLeft: `${left}rem`,
    }}
  >
    {children}
  </div>
)

export const Tips = ({ children }: { children: ReactNode }) => <div className={styles.tipsContainer}>{children}</div>

export const TipsArea = ({ children }: { children: ReactNode }) => (
  <div className={styles.tipsAreaWrapper}>
    <div className={styles.tipsAreaHeader}>
      <Lightbulb size={22} className={styles.tipsAreaIcon} />
      <p>Note</p>
    </div>
    <div>{children}</div>
  </div>
)

export const CodeBlock = ({ children, className }: { children: ReactNode; className?: string }) => {
  const text = typeof children === 'string' ? children : String(children ?? '')
  const [copied, setCopied] = useState(false)
  const showCopy =
    className?.includes('language-bash') ||
    className?.includes('language-html') ||
    className?.includes('language-powershell')

  const copy = () => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(error => {
        console.error('Failed to copy code:', error)
      })
  }

  return (
    <div className={styles.codeBlock}>
      <pre className={className}>
        <code>{text}</code>
      </pre>
      {showCopy ? (
        <button type="button" className={styles.copyButton} onClick={copy}>
          {copied ? 'Copied!' : 'Copy'}
        </button>
      ) : null}
    </div>
  )
}

export const GetRequestInfo: FC = () => {
  const [address, setAddress] = useState<string>('http://127.0.0.1:8114/')
  const [result, setResult] = useState<string | null>(null)

  const requestInfo = async () => {
    try {
      if (!address) {
        setResult('Error: Address is empty')
        return
      }

      const response = await fetch(address, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: 0,
          jsonrpc: '2.0',
          method: 'local_node_info',
          params: [],
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setResult(
          JSON.stringify(
            {
              node_id: data?.result?.node_id,
            },
            null,
            2,
          ),
        )
      } else {
        setResult(`Error: ${response.statusText}`)
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        setResult(`Error: ${error.message}`)
      } else {
        setResult('An unknown error occurred')
      }
    }
  }

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAddress(e.target.value)
  }

  return (
    <div className={styles.requestContainer}>
      <div>
        <input
          type="text"
          value={address}
          onChange={handleInputChange}
          className={styles.requestInput}
          placeholder="Enter address"
        />
      </div>
      <div>
        <button type="button" onClick={requestInfo} className={styles.requestButton}>
          Get Node ID
        </button>
      </div>
      {result ? <CodeBlock className="language-json">{result}</CodeBlock> : null}
    </div>
  )
}

export const BreadCrumbs = ({ title }: { title: string }) => (
  <div className={styles.breadcrumbs}>
    <div>
      <Link to="/" aria-label="Home">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M19.4714 7.40883L10.9 0.327224V0.325766C10.6455 0.114998 10.3277 -3.05176e-05 10 -3.05176e-05C9.67227 -3.05176e-05 9.35451 0.114998 9.1 0.325766L0.528573 7.40883C0.363204 7.54577 0.229918 7.71873 0.138464 7.91503C0.0470103 8.11134 -0.000297571 8.32603 1.40833e-06 8.5434V18.5416C1.40833e-06 18.9284 0.150511 19.2993 0.41842 19.5728C0.686329 19.8463 1.04969 20 1.42857 20H18.5714C18.9503 20 19.3137 19.8463 19.5816 19.5728C19.8495 19.2993 20 18.9284 20 18.5416V8.5434C20.0003 8.32603 19.953 8.11134 19.8615 7.91503C19.7701 7.71873 19.6368 7.54577 19.4714 7.40883ZM5.55908 11.7577C5.057 11.7577 4.64999 12.147 4.64999 12.6272V13.6224C4.64999 14.1027 5.057 14.492 5.55908 14.492H14.4552C14.9573 14.492 15.3643 14.1027 15.3643 13.6224V12.6272C15.3643 12.147 14.9573 11.7577 14.4552 11.7577H5.55908Z"
            fill="white"
          />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M19.4714 7.40883L10.9 0.327224V0.325766C10.6455 0.114998 10.3277 -3.05176e-05 10 -3.05176e-05C9.67227 -3.05176e-05 9.35451 0.114998 9.1 0.325766L0.528573 7.40883C0.363204 7.54577 0.229918 7.71873 0.138464 7.91503C0.0470103 8.11134 -0.000297571 8.32603 1.40833e-06 8.5434V18.5416C1.40833e-06 18.9284 0.150511 19.2993 0.41842 19.5728C0.686329 19.8463 1.04969 20 1.42857 20H18.5714C18.9503 20 19.3137 19.8463 19.5816 19.5728C19.8495 19.2993 20 18.9284 20 18.5416V8.5434C20.0003 8.32603 19.953 8.11134 19.8615 7.91503C19.7701 7.71873 19.6368 7.54577 19.4714 7.40883ZM5.55908 11.7577C5.057 11.7577 4.64999 12.147 4.64999 12.6272V13.6224C4.64999 14.1027 5.057 14.492 5.55908 14.492H14.4552C14.9573 14.492 15.3643 14.1027 15.3643 13.6224V12.6272C15.3643 12.147 14.9573 11.7577 14.4552 11.7577H5.55908Z"
            fill="#0FF082"
          />
        </svg>
      </Link>
    </div>
    <div className={styles.firstLevel}>
      <Link to="/"> Home Page /</Link>
      <Link to="/nodes-map"> Nodes Map /</Link>
    </div>
    <p className={styles.secondLevel}>&nbsp;{title}</p>
  </div>
)
