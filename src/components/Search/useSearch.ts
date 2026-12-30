import { ChangeEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useHistory, useParams } from 'react-router'
import { QueryFunctionContext, useQuery, useQueryClient } from '@tanstack/react-query'
import { addI18nPrefix } from '../../utils/i18n'
import { fetchAggregateSearchResult, getURLBySearchValue } from './utils'

export function useSearch({
  content,
  onEditEnd,
  onClear,
}: {
  content?: string
  onEditEnd?: () => void
  onClear?: () => void
}) {
  const history = useHistory()
  const { locale } = useParams<{ locale?: string }>()
  const queryClient = useQueryClient()
  const [keyword, setKeyword] = useState(content || '')
  const [composing, setComposing] = useState(false)
  const submission = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const searchValue = keyword.trim()
  const query = composing ? '' : searchValue
  const options = useMemo(
    () => ({
      queryKey: ['aggregateSearch', query],
      queryFn: ({ signal }: QueryFunctionContext) => fetchAggregateSearchResult(query, signal),
      staleTime: 30_000,
      cacheTime: 60_000,
      retry: false,
    }),
    [query],
  )

  // Observe the current key immediately so changing it aborts obsolete requests.
  // Suggestions and Enter share both the in-flight request and fresh results.
  const { data, isFetching, isError } = useQuery({ ...options, enabled: false })
  useEffect(() => {
    if (query && query !== content) {
      timer.current = setTimeout(() => queryClient.prefetchQuery(options), 300)
    }
    return () => {
      clearTimeout(timer.current)
      submission.current += 1
    }
  }, [content, options, query, queryClient])

  const navigate = (url: string) => {
    history.push(addI18nPrefix(url, locale))
    onEditEnd?.()
  }

  const handleSearch = async () => {
    if (!query) return
    clearTimeout(timer.current)
    const id = ++submission.current
    const { location } = history
    const url = await getURLBySearchValue(query, () => queryClient.fetchQuery(options))
    if (submission.current !== id || history.location !== location) return
    navigate(url)
  }

  const changeKeyword = (value: string) => {
    submission.current += 1
    setKeyword(value)
    if (!value) onClear?.()
  }

  return {
    keyword,
    searchValue,
    clear: () => changeKeyword(''),
    handleSearch,
    navigate,
    isFetching,
    aggregateSearchResults: isError ? [] : data,
    inputProps: {
      'aria-busy': isFetching,
      onChange: (event: ChangeEvent<HTMLInputElement>) => changeKeyword(event.currentTarget.value),
      onCompositionStart: () => setComposing(true),
      onCompositionEnd: () => setComposing(false),
      onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' && !event.repeat && !event.nativeEvent.isComposing && event.keyCode !== 229) {
          event.preventDefault()
          handleSearch()
        }
      },
    },
  }
}
