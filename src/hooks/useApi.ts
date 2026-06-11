import { useMemo } from 'react';
import type { AxiosInstance } from 'axios';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function useApi(): AxiosInstance {
  const { activeBranchId } = useAuth();
  return useMemo(() => ({ ...api, get: api.get.bind(api) } as AxiosInstance), [activeBranchId]);
}
