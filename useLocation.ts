import { useEffect, useState, useCallback } from 'react';
import { PermissionsAndroid, Platform, ToastAndroid } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

export interface Location {
  latitude: number;
  longitude: number;
  altitude: number | null;
}

export function useLocation() {
  const [location, setLocation] = useState<Location | null>(null);
  const [error, setError] = useState('');
  const [hasPermission, setHasPermission] = useState(false);

  const solicitarPermissao = useCallback(async () => {
    if (Platform.OS !== 'android') return true;

    try {
      const status = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Permissão de Localização',
          message: 'Precisamos acessar sua localização',
        },
      );

      await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.BODY_SENSORS,
      );

      const granted = status === PermissionsAndroid.RESULTS.GRANTED;
      setHasPermission(granted);

      if (!granted) {
        setError('Permissão de localização negada');
        ToastAndroid.show('Permissão negada', ToastAndroid.LONG);
      } else {
        setError('');
      }

      return granted;
    } catch (err: any) {
      setError(err?.message || 'Erro ao solicitar permissão');
      return false;
    }
  }, []);

  const obterAtual = useCallback(() => {
    Geolocation.getCurrentPosition(
      pos => {
        setLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          altitude: pos.coords.altitude ?? null,
        });
        setError('');
      },
      err => {
        const msg = err?.message || 'Erro ao obter localização';
        setError(msg);
        ToastAndroid.show(msg, ToastAndroid.LONG);
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10000 },
    );
  }, []);

  const iniciarWatch = useCallback(() => {
    return Geolocation.watchPosition(
      pos => {
        setLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          altitude: pos.coords.altitude ?? null,
        });
      },
      err => {
        setError(err?.message || 'Erro no watchPosition');
      },
      { enableHighAccuracy: false, distanceFilter: 10, interval: 5000 },
    );
  }, []);

  useEffect(() => {
    (async () => {
      const ok = await solicitarPermissao();
      if (ok) obterAtual();
    })();
  }, []);

  return {
    location,
    error,
    hasPermission,
    solicitarPermissao,
    obterAtual,
    iniciarWatch,
  };
}
