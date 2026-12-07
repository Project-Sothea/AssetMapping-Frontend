import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import Map from '~/features/map/components/Map';
import { isValidCoordinates } from '~/shared/utils/coordinates';

export default function MapScreen() {
  const { lat, lng, focusRequestId } = useLocalSearchParams();

  const pinFocus = useMemo(() => {
    if (typeof lat !== 'string' || typeof lng !== 'string' || !lat.trim() || !lng.trim()) return;
    const coordinates = { lat: Number(lat), lng: Number(lng) };
    if (!isValidCoordinates(coordinates)) return;
    return {
      coordinates,
      requestId:
        typeof focusRequestId === 'string'
          ? focusRequestId
          : `${coordinates.lat},${coordinates.lng}`,
    };
  }, [lat, lng, focusRequestId]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <Map pinFocus={pinFocus} />
    </SafeAreaView>
  );
}
