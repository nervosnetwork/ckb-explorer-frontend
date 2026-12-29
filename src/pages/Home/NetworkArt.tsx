import { memo } from 'react'
import styles from './index.module.scss'

// Reuse a single isometric cell at different scales. The artwork inherits the network accent.
export default memo(function NetworkArt() {
  return (
    <svg viewBox="0 0 640 300" aria-hidden="true" focusable="false" fill="none">
      <defs>
        <pattern id="ckb-grid" width="88" height="44" patternUnits="userSpaceOnUse">
          <path d="M0 0 88 44M88 0 0 44" stroke="currentColor" strokeWidth=".6" opacity=".25" />
          <circle cx="44" cy="22" r="1.5" fill="currentColor" opacity=".45" />
        </pattern>
        <linearGradient id="ckb-top" x2="1" y2="1">
          <stop stopColor="currentColor" stopOpacity=".85" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".16" />
        </linearGradient>
        <linearGradient id="ckb-side" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".42" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".04" />
        </linearGradient>
        <radialGradient id="ckb-glow">
          <stop stopColor="currentColor" stopOpacity=".55" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <g id="ckb-cell" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.2">
          <path d="M0-40 80 0V84L0 124-80 84V0Z" fill="#091c23" />
          <path d="M-80 0 0 40V124L-80 84Z" fill="url(#ckb-side)" />
          <path d="M80 0 0 40V124L80 84Z" fill="url(#ckb-side)" fillOpacity=".45" />
          <path d="M-80 0 0-40 80 0 0 40Z" fill="url(#ckb-top)" />
          <path d="M-80 21 0 61 80 21M-80 42 0 82 80 42M-80 63 0 103 80 63" opacity=".32" />
          <path
            d="M-60-10 20 30V114M-40-20 40 20V104M-20-30 60 10V94M60-10-20 30V114M40-20-40 20V104M20-30-60 10V94"
            opacity=".26"
          />
        </g>
        <g id="ckb-node" fill="currentColor">
          <circle r="13" fill="url(#ckb-glow)" />
          <circle r="2.6" />
        </g>
      </defs>
      <path d="M0 0H640V300H0Z" fill="url(#ckb-grid)" />
      <ellipse className={styles.glow} cx="360" cy="151" rx="242" ry="149" fill="url(#ckb-glow)" opacity=".55" />
      <g stroke="currentColor">
        <path
          d="M0 132 132 66 352 176 616 44M88 264 264 176 440 264 640 164M64 274 240 186M132 22 572 242"
          opacity=".55"
        />
        <path d="M176 0 528 176 640 120M0 220 352 44 640 188M88 0 528 220 640 164" strokeDasharray="3 6" />
      </g>
      <use href="#ckb-cell" transform="translate(232 57) scale(.38)" opacity=".66" />
      <use href="#ckb-cell" transform="translate(469 55) scale(.46)" opacity=".84" />
      <use href="#ckb-cell" transform="translate(558 140) scale(.24)" />
      <use href="#ckb-cell" transform="translate(132 134) scale(.24)" />
      <use href="#ckb-cell" transform="translate(352 120)" />
      <path
        className={styles.glow}
        d="M272 132 352 172 432 132V149L352 189 272 149Z"
        fill="currentColor"
        opacity=".5"
      />
      <use href="#ckb-cell" transform="translate(352 72) scale(1 .67)" />
      <path d="M272 72 352 112 432 72M352 112V155" stroke="#e6fff6" strokeWidth="1.6" />
      <use href="#ckb-cell" transform="translate(212 161) scale(.55)" />
      <use href="#ckb-cell" transform="translate(478 185) scale(.48)" />
      <use href="#ckb-node" x="132" y="66" />
      <use href="#ckb-node" x="264" y="44" />
      <use href="#ckb-node" x="352" y="112" />
      <use href="#ckb-node" x="572" y="66" />
      <use href="#ckb-node" x="88" y="220" />
      <use href="#ckb-node" x="440" y="264" />
    </svg>
  )
})
