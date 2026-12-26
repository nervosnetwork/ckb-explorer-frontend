import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { Dispatch, FC, SetStateAction } from 'react'
import { KBarPortal, KBarPositioner, KBarAnimator, KBarSearch, KBarResults, KBarProvider } from 'kbar'
import { useSearch } from '../Search/useSearch'
import { AggregateSearchResult, SearchResultType } from '../../services/ExplorerService'
import ResultItem from './ResultItem'
import { getDisplayNameByAggregateSearchResult, getURLByAggregateSearchResult } from '../Search/utils'

const KBarContent: FC<{ setOpenCount: Dispatch<SetStateAction<number>> }> = ({ setOpenCount }) => {
  const { t } = useTranslation()
  const close = () => setOpenCount(prev => prev + 1)
  const { keyword, searchValue, inputProps, isFetching, navigate, aggregateSearchResults } = useSearch({
    onEditEnd: close,
  })

  const categories = (aggregateSearchResults ?? []).reduce((acc, result) => {
    if (!acc[result.type]) {
      acc[result.type] = []
    }
    acc[result.type].push(result)
    return acc
  }, {} as Record<SearchResultType, AggregateSearchResult[]>)

  const content = (() => {
    if (isFetching && !aggregateSearchResults) {
      return (
        <div className="flex justify-center items-center py-4 text-lg w-full">
          <Loader2 className="animate-spin text-ink-muted" />
        </div>
      )
    }
    if (aggregateSearchResults && aggregateSearchResults.length === 0 && !!searchValue) {
      return <div className="px-3 py-4 text-sm w-full text-ink-muted text-center">{t('search.no_search_result')}</div>
    }
    // KBar captures Enter globally when mounted. Let the input submit while suggestions are pending.
    if (!aggregateSearchResults?.length) return null
    return (
      <KBarResults
        key={keyword}
        items={Object.entries(categories)
          .map(([type, items]) => [
            type,
            ...items.map(item => ({
              name: getDisplayNameByAggregateSearchResult(item) ?? '',
              ...item,
              id: String(item.id),
              command: {
                perform: () => {
                  const url = getURLByAggregateSearchResult(item)
                  if (url) {
                    navigate(url)
                  }
                },
              },
            })),
          ])
          .flat()}
        onRender={({ item, active }) => {
          return typeof item === 'string' ? (
            <div className="px-3 py-2 uppercase text-sm text-ink-muted font-bold">{item}</div>
          ) : (
            <ResultItem result={item as unknown as AggregateSearchResult} active={active} keyword={keyword} />
          )
        }}
      />
    )
  })()

  return (
    <KBarProvider options={{ enableHistory: false, callbacks: { onClose: close } }}>
      <KBarPortal container={document.body}>
        <KBarPositioner className="z-1">
          <KBarAnimator className="max-w-[600px] w-full bg-surface text-foreground rounded-lg overflow-hidden shadow-lg">
            <KBarSearch
              className="px-3 py-4 text-lg w-full"
              {...inputProps}
              defaultPlaceholder={t('navbar.search_placeholder')}
            />
            {content}
          </KBarAnimator>
        </KBarPositioner>
      </KBarPortal>
    </KBarProvider>
  )
}

export default KBarContent
