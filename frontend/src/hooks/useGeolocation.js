import { useCallback, useState } from 'react';
import { reverseLocate } from '../services/api';

export function useGeolocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const locate = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const msg = 'Browser GPS is not available.';
        setError(msg);
        reject(new Error(msg));
        return;
      }
      setLoading(true);
      setError('');
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const data = await reverseLocate(pos.coords.latitude, pos.coords.longitude);
            setLoading(false);
            resolve(data);
          } catch (err) {
            setLoading(false);
            setError('Could not resolve GPS coordinates.');
            reject(err);
          }
        },
        (err) => {
          setLoading(false);
          const msg = err.code === 1 ? 'Location permission denied.' : 'Unable to fetch GPS position.';
          setError(msg);
          reject(new Error(msg));
        },
        { enableHighAccuracy: false, timeout: 9000, maximumAge: 120000 }
      );
    });
  }, []);

  return { locate, loading, error };
}
