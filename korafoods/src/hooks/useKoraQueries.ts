import { useQuery } from '@tanstack/react-query';
import { koraApi } from '../services/api';

export function useMenuQuery() {
  return useQuery({
    queryKey: ['kora', 'menu'],
    queryFn: () => koraApi.getMenu(),
    staleTime: 30_000,
  });
}

export function useProductDetailQuery(slug: string | undefined) {
  return useQuery({
    queryKey: ['kora', 'product', slug],
    queryFn: () => koraApi.getProductBySlug(slug!),
    enabled: Boolean(slug),
  });
}

export function usePublicSettingsQuery() {
  return useQuery({
    queryKey: ['kora', 'settings'],
    queryFn: () => koraApi.getSettings(),
    staleTime: 60_000,
  });
}

export function useAdminOverviewQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['kora', 'admin', 'overview'],
    queryFn: () => koraApi.getAdminOverview(),
    enabled,
  });
}

export function useAdminOrdersQuery(enabled: boolean, status?: string, search?: string) {
  return useQuery({
    queryKey: ['kora', 'admin', 'orders', status ?? 'All', search ?? ''],
    queryFn: () => koraApi.getAdminOrders({ status, search }),
    enabled,
  });
}

export function useAdminCateringQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['kora', 'admin', 'catering'],
    queryFn: () => koraApi.getAdminCatering(),
    enabled,
  });
}

export function useAdminSettingsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['kora', 'admin', 'settings'],
    queryFn: () => koraApi.getAdminSettings(),
    enabled,
  });
}
