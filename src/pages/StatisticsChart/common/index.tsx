import { ComponentProps, CSSProperties, ReactElement, ReactNode, useCallback, useEffect, useMemo, useRef } from 'react'
import classNames from 'classnames'
import * as echarts from 'echarts/core'
import {
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  VisualMapComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  DatasetComponent,
  DataZoomComponent,
  BrushComponent,
} from 'echarts/components'
import { LineChart, BarChart, PieChart, ScatterChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'
import type { EChartsOption } from 'echarts'
import type { CallbackDataParams } from 'echarts/types/dist/shared'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import Loading from '../../../components/Loading'
import { QueryError } from '../../../components/QueryResult'
import ChartNoDataImage from './chart_no_data.png'
import ChartNoDataAggronImage from './chart_no_data_aggron.png'
import { isMainnet } from '../../../utils/chain'
import SmallLoading from '../../../components/Loading/SmallLoading'
import Content from '../../../components/Content'
import { useIsMobile, useWindowResize } from '../../../hooks'
import { isDeepEqual } from '../../../utils/util'
import { HelpTip } from '../../../components/HelpTip'
import { ChartColor, ChartColorConfig } from '../../../constants/common'
import { useIsDark } from '../../../theme'
import styles from './index.module.scss'

echarts.use([
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  VisualMapComponent,
  GridComponent,
  CanvasRenderer,
  LegendComponent,
  MarkLineComponent,
  DatasetComponent,
  DataZoomComponent,
  BrushComponent,
  LineChart,
  BarChart,
  PieChart,
  ScatterChart,
])

// These colors are also used for axis labels and tooltip keys. Keep their series order.
const darkSeries = (colors: string[]) =>
  colors.map(color => {
    if (color === ChartColor.colors[0]) return '#b29bff'
    if (color === ChartColor.colors[2]) return '#9bb2c0'
    return color
  })

const darkChartColor: ChartColorConfig = {
  ...ChartColor,
  colors: darkSeries(ChartColor.colors),
  moreColors: darkSeries(ChartColor.moreColors),
  cellCount: darkSeries(ChartColor.cellCount),
  totalSupplyColors: darkSeries(ChartColor.totalSupplyColors),
  daoColors: darkSeries(ChartColor.daoColors),
  secondaryIssuanceColors: darkSeries(ChartColor.secondaryIssuanceColors),
  liquidityColors: darkSeries(ChartColor.liquidityColors),
}

const LoadingComp = ({ isThumbnail }: { isThumbnail?: boolean }) => (isThumbnail ? <SmallLoading /> : <Loading show />)

const ChartLoading = ({ show, isThumbnail = false }: { show: boolean; isThumbnail?: boolean }) => {
  const { t } = useTranslation()
  return (
    <div className={classNames(styles.loadingPanel, isThumbnail && styles.isThumbnail)}>
      {show ? (
        <LoadingComp isThumbnail={isThumbnail} />
      ) : (
        <div className={classNames(styles.chartNoDataPanel, isThumbnail && styles.isThumbnail)}>
          <img
            className={isThumbnail ? styles.isThumbnail : ''}
            alt="no data"
            src={isMainnet() ? ChartNoDataImage : ChartNoDataAggronImage}
          />
          <span>{t('statistic.no_data')}</span>
        </div>
      )}
    </div>
  )
}

const ReactChartCore = ({
  option,
  isThumbnail,
  onClick,
  notMerge = false,
  lazyUpdate = false,
  style,
  className = '',
}: {
  option: EChartsOption
  isThumbnail?: boolean
  onClick?: (param: CallbackDataParams) => void
  notMerge?: boolean
  lazyUpdate?: boolean
  style?: CSSProperties
  className?: string
}) => {
  const isDark = useIsDark()
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstanceRef = useRef<echarts.ECharts | null>(null)
  const appliedOption = useRef<EChartsOption>()

  useEffect(() => {
    if (!chartRef.current) return undefined

    const chart = chartInstanceRef.current ?? echarts.init(chartRef.current, isDark ? 'dark' : undefined)
    try {
      if (!chartInstanceRef.current || !isDeepEqual(appliedOption.current, option, ['formatter'])) {
        // Use the card surface underneath the canvas instead of the built-in dark theme's background.
        const displayOption = isDark ? { backgroundColor: 'transparent', ...option } : option
        chart.setOption(displayOption, { notMerge, lazyUpdate })
        appliedOption.current = option
      }
      chartInstanceRef.current = chart
      if (onClick) {
        chart.on('click', onClick)
        return () => {
          chart.off('click', onClick)
        }
      }
    } catch (error) {
      console.error('error', error)
      chart.dispose()
      chartInstanceRef.current = null
      appliedOption.current = undefined
    }
    return undefined
  }, [isDark, onClick, lazyUpdate, notMerge, option])

  useEffect(
    () => () => {
      chartInstanceRef.current?.dispose()
      chartInstanceRef.current = null
      appliedOption.current = undefined
    },
    [isDark],
  )

  const resize = useCallback(() => chartInstanceRef.current?.resize(), [])
  useWindowResize(resize)

  return <div style={{ height: isThumbnail ? '200px' : '70vh', ...style }} className={className} ref={chartRef} />
}

const dataToCsv = (data?: (string | number)[][]) => {
  if (!data || data.length === 0) {
    return undefined
  }
  let csv = ''
  data.forEach(row => {
    csv += row.join(',')
    csv += '\n'
  })
  return csv
}

const ChartPage = ({
  title,
  children,
  description,
  data,
  style,
}: {
  style?: CSSProperties
  title: string
  children: ReactNode
  description?: string
  data?: (string | number)[][]
}) => {
  const csv = dataToCsv(data)
  const { t } = useTranslation()
  const fileName = (title.indexOf(' (') > 0 ? title.substring(0, title.indexOf(' (')) : title)
    .replace(/&/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
  return (
    <Content>
      <div
        className={`${styles.chartDetailTitle} container`}
        // TODO: refactor
        style={{ borderTopLeftRadius: style?.borderRadius, borderTopRightRadius: style?.borderRadius }}
      >
        <div className="chartDetailTitlePanel">
          <span>{title}</span>
          {description && (
            <HelpTip placement="bottom" iconProps={{ alt: 'chart help' }}>
              {description}
            </HelpTip>
          )}
        </div>
        {csv && (
          <a
            className="chartDetailTitleDownload"
            rel="noopener noreferrer"
            href={`data:text/csv;charset=utf-8,${encodeURI(csv)}`}
            target="_blank"
            download={`${fileName}.csv`}
          >
            {t('statistic.download_data')}
          </a>
        )}
      </div>
      <div
        className={`${styles.chartDetailPanel} container`}
        // TODO: refactor
        style={{ borderBottomLeftRadius: style?.borderRadius, borderBottomRightRadius: style?.borderRadius }}
      >
        {children}
      </div>
    </Content>
  )
}

export interface SmartChartPageProps<T> {
  title: string
  description?: string
  note?: string
  isThumbnail?: boolean
  chartProps?: Partial<ComponentProps<typeof ReactChartCore>>
  fetchData: () => Promise<T[]>
  onFetched?: (dataList: T[]) => void
  getEChartOption: (
    dataList: T[],
    chartColor: ChartColorConfig,
    isMobile: boolean,
    isThumbnail?: boolean,
  ) => EChartsOption
  toCSV?: (dataList: T[]) => (string | number)[][]
  queryKey?: string
  style?: CSSProperties
}

export function SmartChartPage<T>({
  title,
  description,
  note,
  isThumbnail = false,
  chartProps,
  fetchData,
  onFetched,
  getEChartOption,
  toCSV,
  queryKey,
  style,
}: SmartChartPageProps<T>): ReactElement {
  const isMobile = useIsMobile()

  const query = useQuery(['SmartChartPage', queryKey], () => fetchData(), { refetchOnWindowFocus: false })
  const dataList = useMemo(() => query.data ?? [], [query.data])
  useEffect(() => {
    if (onFetched && query.data) {
      onFetched(query.data)
    }
  }, [onFetched, query.data])

  const isDark = useIsDark()
  const option = getEChartOption(dataList, isDark ? darkChartColor : ChartColor, isMobile, isThumbnail)
  const finalOption = {
    ...option,
    tooltip: isThumbnail
      ? option.tooltip
      : {
          backgroundColor: isDark ? 'rgba(16, 32, 38, 0.97)' : 'rgba(50, 50, 50, 0.7)',
          borderWidth: isDark ? 1 : 0,
          borderColor: isDark ? '#38515b' : undefined,
          textStyle: {
            color: '#fff',
          },
          ...option.tooltip,
        },
  }

  let content: ReactElement
  if (query.isError && !dataList.length) {
    // Thumbnails are already links to the detail page, so only add a retry button on the detail page.
    content = (
      <div className={classNames(styles.loadingPanel, isThumbnail && styles.isThumbnail)}>
        <QueryError onRetry={isThumbnail ? undefined : () => query.refetch()} />
      </div>
    )
  } else if (!dataList.length) {
    content = <ChartLoading show={query.isLoading} isThumbnail={isThumbnail} />
  } else {
    content = (
      <>
        {query.isError && <QueryError stale onRetry={isThumbnail ? undefined : () => query.refetch()} />}
        <ReactChartCore option={finalOption} isThumbnail={isThumbnail} {...chartProps} style={style} />
      </>
    )
  }

  return isThumbnail ? (
    content
  ) : (
    <ChartPage
      title={title}
      description={description}
      data={dataList.length ? toCSV?.(dataList) : undefined}
      style={style}
    >
      {content}
      {note != null && <div className={styles.chartNotePanel}>{note}</div>}
    </ChartPage>
  )
}

const tooltipColor = (color: string) =>
  `<span style="display:inline-block;margin-right:8px;margin-left:5px;margin-bottom:2px;border-radius:10px;width:6px;height:6px;background-color:${color}"></span>`

const tooltipWidth = (value: string, width: number) =>
  `<span style="width:${width}px;display:inline-block;">${value}:</span>`

export type SeriesItem = { seriesName?: string; name: string; color: string; dataIndex: number }

export { ChartLoading, ReactChartCore, ChartPage, tooltipColor, tooltipWidth }
