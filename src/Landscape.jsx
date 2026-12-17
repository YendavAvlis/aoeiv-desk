import React from 'react'
// Original vector landscape. Stable positions avoid visual jumps when records update.
function Tower({ x, y, w, h, roof = false, flag = false }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <rect width={w} height={h} fill="#253e37" />
      <rect width={w * 0.28} height={h} fill="#516154" />
      <path d={'M-2 0H' + (w + 2) + 'v6H-2z'} fill="#152e2b" />
      {roof ? (
        <path d={'M-3 1L' + w / 2 + ' ' + -w * 1.4 + 'L' + (w + 3) + ' 1Z'} fill="#203832" />
      ) : (
        Array.from({ length: 5 }, (_, i) => (
          <rect key={i} x={(i * w) / 4 - 2} y="-5" width={w / 8 + 1} height={6} fill="#1a322e" />
        ))
      )}
      {Array.from({ length: Math.floor(h / 17) }, (_, i) => (
        <g key={i}>
          <rect
            x={w * 0.43}
            y={10 + i * 17}
            width={2}
            height={6}
            fill={i === 0 ? '#f4cd79' : '#0b231f'}
          />
          <rect x={w * 0.7} y={10 + i * 17} width={2} height={6} fill="#0b231f" />
        </g>
      ))}
      {flag && (
        <g transform={'translate(' + w / 2 + ' ' + (roof ? -w * 1.36 : 0) + ')'}>
          <path d="M0 0V-32" stroke="#2a372b" strokeWidth="1.8" />
          <path d="M1-31C14-34 19-24 36-30L27-23L37-19C22-13 17-23 1-19Z" fill="#b27538" />
        </g>
      )}
    </g>
  )
}
export default function Landscape() {
  return (
    <svg className="land" viewBox="0 0 820 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#668079" />
          <stop offset=".55" stopColor="#dcc792" />
          <stop offset="1" stopColor="#577768" />
        </linearGradient>
        <linearGradient id="fade">
          <stop stopColor="#132d27" />
          <stop offset=".36" stopColor="#132d27" stopOpacity=".86" />
          <stop offset=".75" stopColor="#132d27" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="#ffe8a2" stopOpacity=".9" />
          <stop offset="1" stopColor="#f8e1a0" stopOpacity="0" />
        </radialGradient>
        <pattern id="etch" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 4L4 0" stroke="#ffe9bd" opacity=".09" strokeWidth=".7" />
        </pattern>
        <path
          id="fir"
          d="M0 0l-5 17 3-1-7 16 5-2-9 17 9-3-11 19 13-4v11h4V59l13 4-10-19 8 3-9-17 5 2-7-16 3 1Z"
        />
      </defs>
      <rect width="820" height="320" fill="url(#sky)" />
      <circle cx="547" cy="106" r="160" fill="url(#halo)" />
      <circle cx="547" cy="106" r="55" fill="#ffe5a3" />
      <g fill="#ffedc4" opacity=".38">
        <path d="M370 89L452 85L476 79 498 84 518 86 587 91Z" />
        <path d="M578 65L674 58 711 52 747 56 807 59 820 68Z" />
        <path d="M380 139L455 128 544 137 607 138Z" />
      </g>
      <path
        d="M0 114L252 59 340 138 402 101 458 150 493 132 524 166 597 126 687 154 787 88 820 103V320H0Z"
        fill="#84967e"
      />
      <path
        d="M0 150L256 90 354 137 373 148 402 149 432 181 469 168 522 185 646 149 735 176 771 138 820 122V320H0Z"
        fill="#59786b"
      />
      <path
        d="M0 212L286 114 346 165 408 177 464 212 519 202 578 214 734 186 820 144V320H0Z"
        fill="#365c53"
      />
      <path d="M266 230Q457 203 658 227L648 320H241Z" fill="#a9ad83" />
      <g fill="#223b32">
        {[0, 1, 2, 3, 4].map((v, i) => (
          <path
            key={v}
            transform={
              'translate(' +
              (430 + i * 16) +
              ' ' +
              (73 + Math.sin(i * 2) * 13) +
              ') scale(' +
              (i % 2 ? 0.55 : 0.85) +
              ')'
            }
            d="M0 0q6 0 9 6Q15-1 22 1Q14 2 9 9Q4 2 0 0"
          />
        ))}
      </g>
      <g>
        <Tower x={632} y={100} w={31} h={105} flag roof />
        <Tower x={665} y={87} w={22} h={108} roof />
        <Tower x={602} y={119} w={25} h={100} roof />
        <Tower x={622} y={116} w={53} h={86} />
        <Tower x={685} y={125} w={32} h={80} flag />
        <Tower x={570} y={153} w={19} h={66} roof />
        <Tower x={586} y={163} w={106} h={57} />
        <Tower x={609} y={144} w={22} h={63} />
        <Tower x={671} y={143} w={25} h={66} roof />
        <Tower x={706} y={153} w={32} h={65} />
        <path d="M642 205V181Q650 166 659 181V205" fill="#0c241e" />
      </g>
      <path
        d="M324 303L429 280 470 251 505 243 537 230 559 203 592 194 649 199 694 186 745 193 777 163 820 165V320H324Z"
        fill="#213f37"
      />
      <path
        d="M557 206L592 194 647 200 602 211 589 231 556 237 516 268 471 273 524 239Z"
        fill="#41594a"
      />
      <path d="M736 212L691 231 636 232 603 240 553 269 465 300 724 278Z" fill="#304f41" />
      {[...Array(60)].map((_, i) => {
        const x = 358 + i * 8,
          y = 280 - 105 * Math.max(0, (x - 510) / 330) + Math.sin(i * 3) * 14
        return (
          <use
            key={i}
            href="#fir"
            fill="#15332c"
            transform={'translate(' + x + ' ' + y + ') scale(' + (0.3 + ((i * 11) % 9) / 13) + ')'}
          />
        )
      })}
      <path d="M0 225Q248 197 393 254T820 208V320H0Z" fill="#102e27" />
      {[...Array(24)].map((_, i) => (
        <use
          key={i}
          href="#fir"
          fill="#102e27"
          transform={
            'translate(' +
            (716 + i * 5) +
            ' ' +
            (250 - i * 4 - Math.sin(i * 8) * 20) +
            ') scale(' +
            (0.8 + ((i * 7) % 13) / 11) +
            ')'
          }
        />
      ))}
      <rect width="820" height="320" fill="url(#etch)" />
      <rect width="820" height="320" fill="url(#fade)" />
    </svg>
  )
}
