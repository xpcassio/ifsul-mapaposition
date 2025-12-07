import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Button,
  StyleSheet,
  ScrollView,
  PermissionsAndroid,
  ToastAndroid,
  Platform,
} from 'react-native';

import Geolocation from '@react-native-community/geolocation';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';

interface Location {
  latitude: number;
  longitude: number;
  altitude: number | null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#282c34',
  },
  mapFull: {
    width: '100%',
    height: '100%',
  },
});

const App = () => {
  const [latLng, setLatLng] = useState<Location | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [hasPermission, setHasPermission] = useState(false);

  const solicitarPermissaoLocalizacao = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Permissão de Acesso à Localização',
            message: 'Precisamos acessar sua localização',
            buttonNeutral: 'Perguntar Depois',
            buttonNegative: 'Cancelar',
            buttonPositive: 'OK',
          },
        );

        const ok = granted === PermissionsAndroid.RESULTS.GRANTED;
        setHasPermission(ok);

        if (!ok) {
          const msg = 'Permissão de localização negada';
          setErrorMessage(msg);
          ToastAndroid.show(msg, ToastAndroid.LONG);
        }

        return ok;
      } catch (err: any) {
        setErrorMessage(err?.message || 'Erro ao solicitar permissão');
        return false;
      }
    }

    return true;
  };

  const obterLocalizacaoAtual = () => {
    Geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude, altitude } = position.coords;

        setLatLng({
          latitude,
          longitude,
          altitude: altitude ?? null,
        });

        setErrorMessage('');
      },
      error => {
        const msg = error?.message || 'Erro ao obter localização';
        setErrorMessage(msg);

        if (Platform.OS === 'android') {
          ToastAndroid.show(msg, ToastAndroid.LONG);
        }
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10000 },
    );
  };

  useEffect(() => {
    (async () => {
      const permitted = await solicitarPermissaoLocalizacao();
      if (permitted) obterLocalizacaoAtual();
    })();
  }, []);

  useEffect(() => {
    if (!hasPermission) return;

    const watchId = Geolocation.watchPosition(
      position => {
        setLatLng({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          altitude: position.coords.altitude ?? null,
        });

        ToastAndroid.show(
          `Mudando para: ${position.coords.latitude}, ${position.coords.longitude}`,
          ToastAndroid.SHORT,
        );
      },
      error => {
        setErrorMessage(error?.message || 'Erro ao atualizar localização');
      },
      { enableHighAccuracy: false, distanceFilter: 5, interval: 1000 },
    );

    return () => {
      Geolocation.clearWatch(watchId);
    };
  }, [hasPermission]);

  const handleRetry = async () => {
    setErrorMessage('');
    const permitted = await solicitarPermissaoLocalizacao();
    if (permitted) obterLocalizacaoAtual();
  };

  return (
    <View style={{ flex: 1 }}>
      {latLng ? (
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.mapFull}
          showsUserLocation={true}
          followsUserLocation={true}
          initialRegion={{
            latitude: latLng.latitude,
            longitude: latLng.longitude,
            latitudeDelta: 0.002,
            longitudeDelta: 0.002,
          }}
        />
      ) : (
        <ScrollView style={styles.container}>
          {errorMessage ? (
            <View style={{ padding: 20 }}>
              <Text
                style={{
                  color: '#ff6b6b',
                  textAlign: 'center',
                  marginBottom: 20,
                  fontSize: 16,
                }}
              >
                {errorMessage}
              </Text>
              <Button title="Tentar novamente" onPress={handleRetry} />
              <View style={{ marginTop: 10 }}>
                <Button
                  title="Solicitar Permissão de Localização"
                  onPress={solicitarPermissaoLocalizacao}
                />
              </View>
            </View>
          ) : (
            <View style={{ padding: 20 }}>
              <Text style={{ color: '#fff', textAlign: 'center' }}>
                Obtendo localização...
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

export default App;
