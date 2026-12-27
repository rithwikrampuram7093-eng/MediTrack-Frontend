import { useCallback, useEffect, useState } from 'react';
import { patientApi } from '../api/client';

async function fetchPatients() {
  const data = await patientApi.getAll();
  return Array.isArray(data?.patients) ? data.patients : [];
}

export function usePatients() {
  const [patients, setPatients] = useState([]);
  const [loadedAt, setLoadedAt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    fetchPatients()
      .then((nextPatients) => {
        if (!active) return;
        setPatients(nextPatients);
        setLoadedAt(Date.now());
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load patients.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const nextPatients = await fetchPatients();
      setPatients(nextPatients);
      setLoadedAt(Date.now());
    } catch (requestError) {
      setError(requestError.message || 'Unable to load patients.');
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    patients,
    setPatients,
    loadedAt,
    loading,
    error,
    setError,
    loadPatients,
  };
}
