import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useSpring } from 'framer-motion'
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LineChart,
  Menu,
  RotateCcw,
  Send,
  Settings,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react'

const INITIAL_BALANCE = 10_250_480.0
const INITIAL_CHANGE_AMOUNT = 124_203.5
const INITIAL_CHANGE_PCT = 1.23

const NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, active: true },
  { label: 'Markets', icon: LineChart, active: false },
  { label: 'Portfolio', icon: Wallet, active: false },
  { label: 'Settings', icon: Settings, active: false },
]

const SEED_COINS = [
  { name: 'Bitcoin', symbol: 'BTC', price: 60_842.15, change24hPct: 2.14 },
  { name: 'Ethereum', symbol: 'ETH', price: 3_124.67, change24hPct: 1.82 },
  { name: 'Solana', symbol: 'SOL', price: 142.38, change24hPct: 3.41 },
  { name: 'Cardano', symbol: 'ADA', price: 0.4682, change24hPct: 0.95 },
  { name: 'Polkadot', symbol: 'DOT', price: 6.52, change24hPct: -0.32 },
]

function formatUSD(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

function formatUSDCompact(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: value < 1 ? 4 : 2,
    maximumFractionDigits: value < 1 ? 4 : 2,
  }).format(value)
}

function randomPriceFactor() {
  const magnitude = 0.0001 + Math.random() * 0.0004
  const sign = Math.random() < 0.5 ? 1 : -1
  return 1 + sign * magnitude
}

function biasedChangeDelta() {
  if (Math.random() < 0.12) {
    return -(0.00005 + Math.random() * 0.00035)
  }
  return 0.00008 + Math.random() * 0.00042
}

function SparklineSVG({ points, positive }) {
  const fillId = useId().replace(/:/g, '')
  if (points.length < 2) return null
  const w = 88
  const h = 28
  const min = Math.min(...points)
  const max = Math.max(...points)
  const pad = max === min ? 1 : 0
  const norm = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w
    const t = pad ? 0.5 : (p - min) / (max - min + pad)
    const y = h - t * (h - 4) - 2
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const d = `M ${norm.join(' L ')}`
  const stroke = positive ? 'rgb(52, 211, 153)' : 'rgb(251, 113, 133)'

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="shrink-0 overflow-visible"
      aria-hidden
    >
      <defs>
        <linearGradient id={`spark-fill-${fillId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.25" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`${d} L ${w} ${h} L 0 ${h} Z`}
        fill={`url(#spark-fill-${fillId})`}
        className="opacity-90"
      />
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function AnimatedBalance({ value }) {
  const spring = useSpring(value, { stiffness: 120, damping: 22, mass: 0.4 })
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    spring.set(value)
  }, [value, spring])

  useMotionValueEvent(spring, 'change', (v) => {
    setDisplay(v)
  })

  return <span className="tabular-nums tracking-tight">{formatUSD(display)}</span>
}

function App() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [balance, setBalance] = useState(INITIAL_BALANCE)
  const [changeAmount, setChangeAmount] = useState(INITIAL_CHANGE_AMOUNT)
  const [changePct, setChangePct] = useState(INITIAL_CHANGE_PCT)
  const [emptied, setEmptied] = useState(false)
  const lastBalanceRef = useRef(INITIAL_BALANCE)
  const emptiedRef = useRef(false)
  const [coins, setCoins] = useState(() =>
    SEED_COINS.map((c) => ({
      ...c,
      sparkline: Array.from({ length: 14 }, (_, i) => c.price * (1 + (i / 120) * (Math.random() * 0.02 - 0.01))),
    })),
  )

  const emptyAccount = useCallback(() => {
    setBalance((b) => {
      if (b > 0) lastBalanceRef.current = b
      return 0
    })
    setChangeAmount(0)
    setChangePct(0)
    setEmptied(true)
    emptiedRef.current = true
  }, [])

  const restoreAccount = useCallback(() => {
    setBalance(lastBalanceRef.current || INITIAL_BALANCE)
    setChangeAmount(INITIAL_CHANGE_AMOUNT)
    setChangePct(INITIAL_CHANGE_PCT)
    setEmptied(false)
    emptiedRef.current = false
  }, [])

  const tick = useCallback(() => {
    if (!emptiedRef.current) {
      setBalance((b) => b * randomPriceFactor())
      setChangeAmount((a) => {
        const next = a * (1 + biasedChangeDelta())
        return Math.abs(next) < 500 ? a : next
      })
      setChangePct((p) => {
        const drift = biasedChangeDelta() * (Math.random() < 0.5 ? 8 : 4)
        let next = p + drift * 100
        next = Math.min(4.5, Math.max(-0.35, next))
        return next
      })
    }
    setCoins((prev) =>
      prev.map((row) => {
        const factor = randomPriceFactor()
        const nextPrice = row.price * factor
        const pctDrift =
          Math.random() < 0.1
            ? -(0.005 + Math.random() * 0.04)
            : 0.003 + Math.random() * 0.05
        let nextPct = row.change24hPct + pctDrift
        nextPct = Math.min(8, Math.max(-0.85, nextPct))
        const nextSpark = [...row.sparkline.slice(1), nextPrice * (1 + (Math.random() - 0.5) * 0.002)]
        return {
          ...row,
          price: nextPrice,
          change24hPct: nextPct,
          sparkline: nextSpark,
        }
      }),
    )
  }, [])

  useEffect(() => {
    const id = setInterval(tick, 3000)
    return () => clearInterval(id)
  }, [tick])

  const changePositive = changeAmount >= 0 && changePct >= 0

  const headerMotion = useMemo(
    () => ({
      initial: { opacity: 0, y: -12 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
    }),
    [],
  )

  return (
    <div className="min-h-svh bg-slate-950 text-slate-200">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-15%,rgba(52,211,153,0.09),transparent_55%)]" />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_40%_at_100%_0%,rgba(99,102,241,0.06),transparent_50%)]" />

      <motion.header
        {...headerMotion}
        className="relative z-20 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="inline-flex rounded-lg border border-slate-700/80 bg-slate-900/60 p-2 text-slate-300 lg:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="size-5" strokeWidth={1.75} />
            </button>
            <div className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400/20 to-indigo-500/20 ring-1 ring-emerald-500/20">
                <Wallet className="size-4 text-emerald-400" strokeWidth={1.75} />
              </div>
              <div className="min-w-0 text-left">
                <p className="truncate text-sm font-semibold tracking-tight text-white">Apex Portfolio</p>
                <p className="hidden text-xs text-slate-500 sm:block">Institutional-grade overview</p>
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV.map((item) => (
              <a
                key={item.label}
                href="#"
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  item.active
                    ? 'bg-slate-800/90 text-white ring-1 ring-slate-700/80'
                    : 'text-slate-400 hover:bg-slate-900/80 hover:text-slate-200'
                }`}
              >
                <item.icon className="size-4 opacity-80" strokeWidth={1.75} />
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-amber-300/95 sm:inline-flex">
              Account
            </span>
            <button
              type="button"
              className="hidden rounded-lg border border-slate-700/80 bg-slate-900/50 p-2 text-slate-400 transition-colors hover:border-slate-600 hover:text-slate-200 sm:inline-flex"
              aria-label="Notifications"
            >
              <Bell className="size-5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/60 py-1.5 pl-2 pr-2 text-left text-sm text-slate-200 transition-colors hover:border-slate-600 sm:pl-2.5 sm:pr-3"
            >
              <span className="hidden max-w-[8rem] truncate font-medium text-slate-100 sm:inline">
                sarah.morgan@portfolio.app
              </span>
              <ChevronDown className="size-4 text-slate-500" />
            </button>
          </div>
        </div>

        <div className="border-t border-slate-800/60 px-4 py-2 sm:hidden">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-300/95">
            Account
          </span>
        </div>
      </motion.header>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
            aria-label="Close menu"
            onClick={() => setMobileNavOpen(false)}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="absolute right-0 top-0 flex h-full w-[min(100%,280px)] flex-col border-l border-slate-800 bg-slate-950 p-4 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-white">Navigation</span>
              <button
                type="button"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-900 hover:text-white"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV.map((item) => (
                <a
                  key={item.label}
                  href="#"
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${
                    item.active ? 'bg-slate-800 text-white' : 'text-slate-400'
                  }`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <item.icon className="size-5" strokeWidth={1.75} />
                  {item.label}
                </a>
              ))}
            </nav>
          </motion.div>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/40 p-6 shadow-[0_0_0_1px_rgba(15,23,42,0.6)] sm:p-8"
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/[0.04] via-transparent to-indigo-500/[0.05]" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-800/80 px-2 py-0.5 text-xs font-medium text-slate-300 ring-1 ring-slate-700/80">
                  <TrendingUp className="size-3.5 text-emerald-400" strokeWidth={2} />
                  Total balance
                </span>
                <span className="text-slate-500">Updated live (mock)</span>
              </div>

              <div className="relative inline-block max-w-full">
                <div
                  className="pointer-events-none absolute -inset-x-6 -inset-y-2 overflow-hidden rounded-xl opacity-90"
                  aria-hidden
                >
                  <div
                    className="animate-balance-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.07] to-transparent"
                    style={{ left: '-20%' }}
                  />
                </div>
                <motion.p
                  className="relative text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl animate-balance-pulse"
                  layout
                >
                  <AnimatedBalance value={balance} />
                </motion.p>
              </div>

              <motion.div
                key={changePositive ? 'up' : 'down'}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35 }}
                className={`flex flex-wrap items-center gap-2 text-sm font-medium sm:text-base ${
                  changePositive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {changePositive ? (
                  <TrendingUp className="size-5 shrink-0" strokeWidth={2} />
                ) : (
                  <TrendingDown className="size-5 shrink-0" strokeWidth={2} />
                )}
                <span className="tabular-nums">
                  {changePositive ? '+' : ''}
                  {formatUSD(changeAmount)} ({changePositive ? '+' : ''}
                  {changePct.toFixed(2)}%)
                </span>
                <span className="text-slate-500 font-normal">24h</span>
              </motion.div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={emptyAccount}
                  disabled={emptied}
                  className="inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300 transition-colors hover:border-rose-500/60 hover:bg-rose-500/15 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-rose-500/30 disabled:hover:bg-rose-500/10"
                >
                  <Send className="size-4" strokeWidth={1.75} />
                  Transfer out
                </button>
                <button
                  type="button"
                  onClick={restoreAccount}
                  disabled={!emptied}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/60 px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-700/80 disabled:hover:text-slate-300"
                >
                  <RotateCcw className="size-4" strokeWidth={1.75} />
                  Restore
                </button>
                {emptied && (
                  <span className="text-xs text-slate-500">Account emptied — balance transferred</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:max-w-md lg:max-w-xs">
              {[
                { label: 'Available', value: balance * 0.31 },
                { label: 'In orders', value: balance * 0.12 },
                { label: 'Staking', value: balance * 0.42 },
                { label: 'Rewards', value: balance * 0.15 },
              ].map((box) => (
                <motion.div
                  key={box.label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.12 }}
                  className="rounded-xl border border-slate-800/90 bg-slate-950/50 px-3 py-3"
                >
                  <p className="text-xs text-slate-500">{box.label}</p>
                  <p className="mt-1 truncate text-sm font-semibold tabular-nums text-slate-100">
                    {formatUSD(box.value)}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8"
        >
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white sm:text-xl">Markets</h2>
              <p className="text-sm text-slate-500">Spot reference prices with intraday motion (simulated)</p>
            </div>
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/30 shadow-inner lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800/90 bg-slate-950/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3 pl-5 sm:pl-6">Name</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">24h Change</th>
                    <th className="px-4 py-3 pr-5 text-right sm:pr-6">Last 24h</th>
                  </tr>
                </thead>
                <tbody>
                  {coins.map((row, i) => {
                    const positive = row.change24hPct >= 0
                    return (
                      <motion.tr
                        key={row.symbol}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.05 * i }}
                        className="border-b border-slate-800/60 last:border-b-0 hover:bg-slate-800/25"
                      >
                        <td className="px-4 py-4 pl-5 sm:pl-6">
                          <div className="flex items-center gap-3">
                            <div
                              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-200 ring-1 ring-slate-700/80"
                              aria-hidden
                            >
                              {row.symbol.slice(0, 1)}
                            </div>
                            <div>
                              <p className="font-medium text-slate-100">{row.name}</p>
                              <p className="text-xs text-slate-500">{row.symbol}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <motion.span
                            key={row.price}
                            initial={{ opacity: 0.65 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                            className="font-medium tabular-nums text-slate-100"
                          >
                            {formatUSDCompact(row.price)}
                          </motion.span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <span
                            className={`inline-flex items-center justify-end gap-1 font-semibold tabular-nums ${
                              positive ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {positive ? (
                              <TrendingUp className="size-4" strokeWidth={2} />
                            ) : (
                              <TrendingDown className="size-4" strokeWidth={2} />
                            )}
                            {positive ? '+' : ''}
                            {row.change24hPct.toFixed(2)}%
                          </span>
                        </td>
                        <td className="px-4 py-4 pr-5 text-right sm:pr-6">
                          <div className="inline-flex justify-end">
                            <SparklineSVG points={row.sparkline} positive={positive} />
                          </div>
                        </td>
                      </motion.tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <ul className="mt-0 space-y-3 lg:hidden">
            {coins.map((row) => {
              const positive = row.change24hPct >= 0
              return (
                <li
                  key={`m-${row.symbol}`}
                  className="rounded-xl border border-slate-800/90 bg-slate-900/40 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-white">{row.name}</p>
                      <p className="text-xs text-slate-500">{row.symbol}</p>
                    </div>
                    <SparklineSVG points={row.sparkline} positive={positive} />
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">Price</p>
                      <p className="text-base font-semibold tabular-nums text-slate-100">
                        {formatUSDCompact(row.price)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">24h</p>
                      <p
                        className={`font-semibold tabular-nums ${positive ? 'text-emerald-400' : 'text-rose-400'}`}
                      >
                        {positive ? '+' : ''}
                        {row.change24hPct.toFixed(2)}%
                      </p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </motion.section>
      </main>
    </div>
  )
}

export default App
