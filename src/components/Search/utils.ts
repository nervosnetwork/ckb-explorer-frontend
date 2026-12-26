import { explorerService, Response, SearchResultType, type AggregateSearchResult } from '../../services/ExplorerService'
import { getReverseAddresses } from '../../services/DidService'
import { ethToCKb as DidEthToCkb } from '../../utils/did'
import { addPrefixForHash } from '../../utils/string'
import { HttpErrorCode, SearchFailType, TYPE_ID_CODE_HASH } from '../../constants/common'
import { isChainTypeError } from '../../utils/chain'
import { isRequestError } from '../../utils/error'
import { isValidBTCAddress } from '../../utils/bitcoin'

export const getURLByAggregateSearchResult = (result: AggregateSearchResult) => {
  const { type, attributes } = result
  switch (type) {
    // 1. when query by type_id, first it will use type_id as args to find type script, then use this type script's script_hash as code_hash to find script
    // 2. when query by code_hash, it will directly query script by code_hash
    case SearchResultType.TypeScript:
      if (attributes.codeHash === TYPE_ID_CODE_HASH) {
        return `/script/${attributes.scriptHash}/${attributes.hashType}`
      }
      return `/script/${attributes.codeHash}/${attributes.hashType}`

    case SearchResultType.LockScript:
      return `/script/${attributes.codeHash}/${attributes.hashType}`

    case SearchResultType.Block:
      return `/block/${attributes.blockHash}`

    case SearchResultType.Transaction:
      return `/transaction/${attributes.transactionHash}`

    case SearchResultType.Address:
      return `/address/${attributes.addressHash}`

    case SearchResultType.LockHash:
      return `/address/${attributes.addressHash}`

    case SearchResultType.UDT:
      if (attributes.udtType === 'omiga_inscription') {
        return `/inscription/${attributes.typeHash}`
      }
      if (attributes.udtType === 'sudt') {
        return `/sudt/${attributes.typeHash}`
      }
      if (['xudt', 'xudt_compatible'].includes(attributes.udtType)) {
        return `/xudt/${attributes.typeHash}`
      }
      break

    case SearchResultType.TokenCollection:
      if (attributes.standard === 'spore') {
        return `/dob-collections/${attributes.sn}`
      }
      return `/nft-collections/${attributes.sn}`

    case SearchResultType.TokenItem:
      return `/nft-info/${attributes.tokenCollection.sn}/${attributes.tokenId}`

    case SearchResultType.BtcTx:
      return `/transaction/${attributes.ckbTransactionHash}`

    case SearchResultType.DID:
      return `/address/${attributes.address}`

    case SearchResultType.BtcAddress:
      return `/address/${attributes.addressHash}`

    case SearchResultType.FiberGraphNode:
      return `/fiber/graph/node/${attributes.nodeId}`

    default:
      break
  }
}

export const getDisplayNameByAggregateSearchResult = (result: AggregateSearchResult) => {
  const { type, attributes } = result
  if (type === SearchResultType.Block) {
    return attributes.number
  }
  if (type === SearchResultType.Transaction) {
    return attributes.transactionHash
  }
  if (type === SearchResultType.Address) {
    return attributes.addressHash
  }
  if (type === SearchResultType.LockHash) {
    return attributes.lockHash
  }
  if (type === SearchResultType.UDT) {
    return attributes.symbol ?? attributes.fullName
  }
  if (type === SearchResultType.TypeScript) {
    return attributes.scriptHash
  }
  if (type === SearchResultType.LockScript) {
    return attributes.codeHash
  }
  if (type === SearchResultType.BtcTx) {
    return attributes.transactionHash
  }
  if (type === SearchResultType.TokenCollection) {
    return attributes.name
  }
  if (type === SearchResultType.TokenItem) {
    return attributes.name ?? attributes.tokenCollection.name
  }
  if (type === SearchResultType.DID) {
    return attributes.did
  }
  if (type === SearchResultType.BtcAddress) {
    return attributes.addressHash
  }
  if (type === SearchResultType.FiberGraphNode) {
    return attributes.peerId
  }
}

const ALLOW_SEARCH_TYPES = [
  SearchResultType.Address,
  SearchResultType.Block,
  SearchResultType.BtcTx,
  SearchResultType.LockHash,
  SearchResultType.LockScript,
  SearchResultType.Transaction,
  SearchResultType.TypeScript,
  SearchResultType.TokenCollection,
  SearchResultType.TokenItem,
  SearchResultType.UDT,
  SearchResultType.DID,
  SearchResultType.BtcAddress,
  SearchResultType.FiberGraphNode,
]

export async function fetchAggregateSearchResult(
  searchValue: string,
  signal?: AbortSignal,
): Promise<AggregateSearchResult[]> {
  const query = /^\d{1,3}(,\d{3})+$/.test(searchValue) ? searchValue.replace(/,/g, '') : addPrefixForHash(searchValue)
  const [response, addresses] = await Promise.allSettled([
    explorerService.api.fetchAggregateSearchResult(query, signal),
    searchValue.endsWith('.bit') ? getReverseAddresses(searchValue, signal) : null,
  ])
  const ETH_COIN_TYPE = '60'
  const ethAddr =
    addresses.status === 'fulfilled' && addresses.value?.find(item => item.key_info.coin_type === ETH_COIN_TYPE)
  if (response.status === 'rejected' && !ethAddr) throw response.reason
  const results =
    response.status === 'fulfilled' ? response.value.data.filter(item => ALLOW_SEARCH_TYPES.includes(item.type)) : []
  if (ethAddr) {
    // Enter should prefer an exact .bit match over partial suggestions.
    results.unshift({
      id: Math.random(),
      type: SearchResultType.DID,
      attributes: {
        did: searchValue,
        address: DidEthToCkb(ethAddr.key_info.key),
      },
    })
  }
  return results
}

export const getURLBySearchValue = async (query: string, loadResults: () => Promise<AggregateSearchResult[]>) => {
  if (isValidBTCAddress(query)) return `/address/${query}`
  const encoded = encodeURIComponent(query)
  // Token names can start with ckb or ckt too. Only addresses include the bech32 separator.
  if (/^ck[bt]1/.test(query) && isChainTypeError(query)) {
    return `/search/fail?type=${SearchFailType.CHAIN_ERROR}&q=${encoded}`
  }

  try {
    const [first] = await loadResults()
    const url = first && getURLByAggregateSearchResult(first)
    if (url) return url
  } catch (error) {
    if (
      isRequestError<Response.Error[]>(error) &&
      error.response?.status === 404 &&
      Array.isArray(error.response.data) &&
      error.response.data.some(item => item.code === HttpErrorCode.NOT_FOUND_ADDRESS)
    ) {
      return `/address/${encoded}`
    }
  }
  return `/search/fail?q=${encoded}`
}
