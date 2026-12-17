import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';

const SiteContext = createContext(null);

/** Thông tin công khai của cuộc thi (vòng thi, đợt thi, liên hệ, tin tức) tải từ máy chủ. */
export function SiteProvider({ children }) {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(() => {
    setError('');
    return api('/overview')
      .then(setOverview)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(() => ({ overview, error, loading: !overview && !error, reload }), [overview, error, reload]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
