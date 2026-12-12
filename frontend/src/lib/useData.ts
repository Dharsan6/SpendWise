import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import api, { apiError } from './api';

export function useData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get<T>(path)
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) toast.error(apiError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [path, reload]);

  const refresh = useCallback(() => setReload((x) => x + 1), []);

  return { data, loading, refresh };
}
