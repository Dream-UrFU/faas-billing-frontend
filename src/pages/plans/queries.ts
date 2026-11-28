import { queryOptions } from '@tanstack/react-query'
import { endpoints } from '../../shared/api/endpoints'

export const planQueries = {
  list: () =>
    queryOptions({
      queryKey: ['plans'],
      queryFn: ({ signal }) => endpoints.plans(signal),
    }),
  versions: (planId: string) =>
    queryOptions({
      queryKey: ['plans', planId, 'versions'],
      queryFn: ({ signal }) => endpoints.planVersions(planId, signal),
    }),
}
