import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type {
  Activity,
  ActivityInput,
  Contact,
  ContactDetail,
  ContactInput,
  ContactStatus,
  Dashboard,
  Deal,
  DealDetail,
  DealInput,
  DeleteImpact,
  Organization,
  OrganizationDetail,
  OrganizationInput,
  Pipeline,
  RecordKind,
} from './types'

export const keys = {
  organizations: ['organizations'] as const,
  organization: (id: number) => ['organizations', id] as const,
  contacts: (status?: ContactStatus) => ['contacts', 'list', status ?? 'all'] as const,
  contact: (id: number) => ['contacts', id] as const,
  deals: ['deals', 'list'] as const,
  deal: (id: number) => ['deals', id] as const,
  pipeline: ['pipeline'] as const,
  dashboard: ['dashboard'] as const,
  deleteImpact: (kind: RecordKind, id: number) => ['delete-impact', kind, id] as const,
}

const path: Record<RecordKind, string> = {
  organization: '/organizations',
  contact: '/contacts',
  deal: '/deals',
}

// ---------- queries ----------

export const useOrganizations = () =>
  useQuery({
    queryKey: keys.organizations,
    queryFn: () => api.get<Organization[]>('/organizations'),
  })

export const useOrganization = (id: number) =>
  useQuery({
    queryKey: keys.organization(id),
    queryFn: () => api.get<OrganizationDetail>(`/organizations/${id}`),
  })

export const useContacts = (status?: ContactStatus) =>
  useQuery({
    queryKey: keys.contacts(status),
    queryFn: () => api.get<Contact[]>(status ? `/contacts?status=${status}` : '/contacts'),
  })

export const useContact = (id: number) =>
  useQuery({ queryKey: keys.contact(id), queryFn: () => api.get<ContactDetail>(`/contacts/${id}`) })

export const useDeals = () =>
  useQuery({ queryKey: keys.deals, queryFn: () => api.get<Deal[]>('/deals') })

export const useDeal = (id: number) =>
  useQuery({ queryKey: keys.deal(id), queryFn: () => api.get<DealDetail>(`/deals/${id}`) })

export const usePipeline = () =>
  useQuery({ queryKey: keys.pipeline, queryFn: () => api.get<Pipeline>('/pipeline') })

export const useDashboard = () =>
  // D7: figures are recomputed on every visit.
  useQuery({
    queryKey: keys.dashboard,
    queryFn: () => api.get<Dashboard>('/dashboard'),
    staleTime: 0,
  })

export const useDeleteImpact = (kind: RecordKind, id: number | null) =>
  useQuery({
    queryKey: keys.deleteImpact(kind, id ?? 0),
    queryFn: () => api.get<DeleteImpact>(`${path[kind]}/${id}/delete-impact`),
    enabled: id !== null,
    staleTime: 0,
  })

// ---------- mutations ----------
// Records are linked (counts, totals, timelines, dashboard), so every change
// refreshes all cached queries. The lists are small, so this stays fast.

function useChange<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>) {
  const client = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => client.invalidateQueries() })
}

export const useCreateOrganization = () =>
  useChange((body: OrganizationInput) => api.post<Organization>('/organizations', body))
export const useUpdateOrganization = () =>
  useChange(({ id, ...body }: Partial<OrganizationInput> & { id: number }) =>
    api.patch<Organization>(`/organizations/${id}`, body),
  )

export const useCreateContact = () =>
  useChange((body: ContactInput) => api.post<Contact>('/contacts', body))
export const useUpdateContact = () =>
  useChange(({ id, ...body }: Partial<ContactInput> & { id: number }) =>
    api.patch<Contact>(`/contacts/${id}`, body),
  )

export const useCreateDeal = () => useChange((body: DealInput) => api.post<Deal>('/deals', body))
export const useUpdateDeal = () =>
  useChange(({ id, ...body }: Partial<DealInput> & { id: number }) =>
    api.patch<Deal>(`/deals/${id}`, body),
  )

const plural: Record<RecordKind, string> = {
  organization: 'organizations',
  contact: 'contacts',
  deal: 'deals',
}

/**
 * Deleting refreshes everything except the deleted record itself, which would
 * now answer 404 (and log a console error) if its page refetched it.
 */
export function useDeleteRecord(kind: RecordKind) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`${path[kind]}/${id}`),
    onSuccess: (_result, id) => {
      const isGone = (key: readonly unknown[]) =>
        (key[0] === plural[kind] && key[1] === id) ||
        (key[0] === 'delete-impact' && key[1] === kind && key[2] === id)
      setTimeout(() => {
        client.removeQueries({ predicate: (query) => isGone(query.queryKey) })
      }, 1000)
      return client.invalidateQueries({ predicate: (query) => !isGone(query.queryKey) })
    },
  })
}

export const useCreateActivity = () =>
  useChange((body: ActivityInput) => api.post<Activity>('/activities', body))
export const useUpdateActivity = () =>
  useChange(({ id, ...body }: Partial<ActivityInput> & { id: number }) =>
    api.patch<Activity>(`/activities/${id}`, body),
  )
export const useDeleteActivity = () => useChange((id: number) => api.delete(`/activities/${id}`))
