import { useEffect, useState } from 'react'
import quotes from './quotes.json'
import styles from './index.module.scss'

const Quote = () => {
  const [text, setText] = useState<string>()
  const [avatarImg, setAvatarImg] = useState<string>()

  useEffect(() => {
    const index = Math.floor(Math.random() * quotes.length)
    setText(quotes[index])
    setAvatarImg(`/nodes-map/${Math.ceil(Math.random() * 4)}.png`)
  }, [])

  return (
    <>
      {text ? (
        <div className={styles.tips}>
          <img src={avatarImg} alt="people" />
          <div className={styles.content}>
            {text}
            <span>
              {' '}
              —{' '}
              <a
                href="https://github.com/nervosnetwork/rfcs/blob/master/rfcs/0002-ckb/0002-ckb.md"
                target="_blank"
                rel="noreferrer"
              >
                CKB Whitepaper, 2018
              </a>
            </span>
          </div>
        </div>
      ) : null}
    </>
  )
}

export default Quote
