import 'react-native-get-random-values';
import type { Pin } from '@assetmapping/shared-types';
import { MaterialIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import {
  Camera,
  CircleLayer,
  Images,
  LocationPuck,
  MapView,
  ShapeSource,
  SymbolLayer,
} from '@rnmapbox/maps';
import * as Location from 'expo-location';
import type { Feature } from 'geojson';
import { useState, useEffect, useRef, useCallback } from 'react';
import { AppState, View, Text, Alert, Keyboard, TouchableOpacity, StyleSheet } from 'react-native';

import pin from '~/assets/pin.png';
import { useFetchLocalPins } from '~/features/pins/hooks/useFetchPins';
import { convertPinsToPointCollection } from '~/features/pins/utils/convertPinsToCollection';
import { useTransferState } from '~/hooks/RealTimeSync/useTransferState';
import MapboxGL from '~/services/mapbox';
import { isValidCoordinates, type Coordinates } from '~/shared/utils/coordinates';

import { PinModal } from '../../pins/components/PinModal';
import { parseCoordinateSearch } from '../utils/parseCoordinateSearch';

import { CoordinateSearchBar } from './CoordinateSearchBar';

// Default style; can be toggled at runtime
const DEFAULT_STYLE_URL = MapboxGL.StyleURL.SatelliteStreet;
// Existing offline packs contain Streets, not satellite imagery.
const OFFLINE_STYLE_URL = MapboxGL.StyleURL.Street;

type MapProps = {
  pinFocus?: { coordinates: Coordinates; requestId: string };
};

type CameraTarget = {
  coordinates: Coordinates;
  zoomLevel: number;
  animationDuration?: number;
};

// RNMapbox passes this payload at runtime even though its callback type has no arguments.
type MapLoadError = { error?: string; tileId?: string };
type MapIssue = 'unavailable' | 'limited';

const DEFAULT_COORDS = { lat: 12.794459, lng: 103.308443 };
const DEFAULT_ZOOM = 10;
const PIN_ZOOM = 18;
const MAX_ZOOM = 20;
const MAX_MAP_LATITUDE = 85.05112878;

function canDisplayOnMap(coordinates: Coordinates) {
  return isValidCoordinates(coordinates) && Math.abs(coordinates.lat) <= MAX_MAP_LATITUDE;
}

type PinModalState =
  | { mode: 'create'; coords: Coordinates; fromSearch?: boolean }
  | { mode: 'view'; pin: Pin }
  | null;

export default function Map({ pinFocus }: MapProps = {}) {
  const pins = useFetchLocalPins();
  const [mapKey, setMapKey] = useState(0);
  const mapGeneration = useRef(0);
  const styleLoaded = useRef(false);
  const cameraRef = useRef<Camera>(null);
  const handledPinFocus = useRef<string | undefined>(undefined);
  const [styleUrl, setStyleUrl] = useState<string>(DEFAULT_STYLE_URL);
  const [mapIssue, setMapIssue] = useState<MapIssue | null>(null);

  const [pinModalState, setPinModalState] = useState<PinModalState>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<Coordinates | null>(null);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget>({
    coordinates: DEFAULT_COORDS,
    zoomLevel: DEFAULT_ZOOM,
  });

  const screenIsFocused = useIsFocused();
  const { busy } = useTransferState();
  const { coordinates: targetCoords, zoomLevel } = cameraTarget;
  const showSearchMarker = searchResult && canDisplayOnMap(searchResult);

  useEffect(() => {
    if (!screenIsFocused || !pinFocus || handledPinFocus.current === pinFocus.requestId) return;
    if (!canDisplayOnMap(pinFocus.coordinates)) return;

    handledPinFocus.current = pinFocus.requestId;
    setSearchInput('');
    setSearchError(null);
    setSearchResult(null);
    // A flight animation can be lost while iOS reattaches the Map tab.
    setCameraTarget({
      coordinates: pinFocus.coordinates,
      zoomLevel: PIN_ZOOM,
      animationDuration: 0,
    });
  }, [pinFocus, screenIsFocused]);

  const moveToTarget = useCallback(() => {
    const { coordinates, zoomLevel, animationDuration = 600 } = cameraTarget;
    cameraRef.current?.setCamera({
      centerCoordinate: [coordinates.lng, coordinates.lat],
      zoomLevel,
      animationMode: animationDuration === 0 ? 'moveTo' : undefined,
      animationDuration,
    });
  }, [cameraTarget]);

  useEffect(() => {
    moveToTarget();
  }, [moveToTarget]);

  const changeSearchInput = (value: string) => {
    setSearchInput(value);
    setSearchError(null);
    setSearchResult(null);
  };

  const searchCoordinates = () => {
    const result = parseCoordinateSearch(searchInput);
    if (!result.ok) {
      setSearchResult(null);
      setSearchError(result.message);
      return;
    }
    Keyboard.dismiss();
    setSearchError(null);
    setSearchResult(result.coordinates);
    if (canDisplayOnMap(result.coordinates)) {
      setCameraTarget({ coordinates: result.coordinates, zoomLevel: PIN_ZOOM });
    }
  };

  useEffect(() => {
    const setupLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.warn('Location permission not granted');
          return;
        }

        MapboxGL.locationManager.start();
      } catch (e) {
        console.warn('Failed to start Mapbox location manager', e);
      }
    };

    setupLocation();

    return () => {
      MapboxGL.locationManager.stop();
    };
  }, []);

  const refreshMap = useCallback(() => {
    mapGeneration.current += 1;
    styleLoaded.current = false;
    setMapIssue(null);
    setMapKey(mapGeneration.current);
  }, []);

  // Recreate the native map surface after the app resumes from the background.
  useEffect(() => {
    let previousState = AppState.currentState;
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && previousState !== 'active' && screenIsFocused) {
        refreshMap();
      }
      previousState = nextState;
    });

    return () => subscription.remove();
  }, [refreshMap, screenIsFocused]);

  const selectStyle = (url: string) => {
    setStyleUrl(url);
    refreshMap();
  };

  const handleMapLoadingError = (event?: MapLoadError) => {
    if (mapKey !== mapGeneration.current) return;

    const message = event?.error ?? '';
    const styleError = /(?:failed to (?:load|parse) (?:the )?style|invalid uri)/i.test(message);
    const connectionError =
      /connectivity is disabled|offline|not connected to (?:the )?internet|network (?:is )?unreachable|network connection was lost/i.test(
        message
      );

    if (styleUrl === DEFAULT_STYLE_URL && styleError && connectionError) {
      selectStyle(OFFLINE_STYLE_URL);
      return;
    }

    const resourceError =
      !!event?.tileId || /failed to load (?:tile|icon set|sprite|glyph)/i.test(message);
    if (resourceError || (!styleError && styleLoaded.current)) {
      setMapIssue((issue) => issue ?? 'limited');
      return;
    }
    setMapIssue('unavailable');
  };

  const handleStyleLoaded = () => {
    if (mapKey !== mapGeneration.current) return;
    styleLoaded.current = true;
    setMapIssue((issue) => (issue === 'unavailable' ? 'limited' : issue));
    moveToTarget();
  };

  const handleMapLoaded = () => {
    if (mapKey === mapGeneration.current && styleLoaded.current) setMapIssue(null);
  };

  const handleDropPin = async (feature: Feature) => {
    // Type guard to ensure it's a Point geometry
    if (feature.geometry.type !== 'Point') return;

    const [lng, lat] = feature.geometry.coordinates;

    if (isValidCoordinates({ lat, lng })) {
      setPinModalState({ mode: 'create', coords: { lat, lng } });
    }
  };

  const handleCenterOnUser = async () => {
    try {
      const loc = await MapboxGL.locationManager.getLastKnownLocation();
      const coords = loc?.coords;
      if (!coords || !canDisplayOnMap({ lat: coords.latitude, lng: coords.longitude })) {
        Alert.alert(
          'Location not ready',
          'We are still getting your location. Please try again in a few seconds.'
        );
        return;
      }

      setCameraTarget({
        coordinates: { lat: coords.latitude, lng: coords.longitude },
        zoomLevel: 16,
      });
    } catch (error) {
      console.warn('⚠️ Failed to center on user location', error);
      Alert.alert('Location unavailable', 'Unable to access your current location.');
    }
  };

  const handleOpenPin = async (event: { features: Feature[] }) => {
    const pressedFeature = event.features[0];
    if (pressedFeature?.properties) {
      const pinId = pressedFeature.properties.id as string | undefined;
      if (!pinId) return;
      const pinData = pins?.find((p) => p.id === pinId);
      if (!pinData) return;
      setPinModalState({ mode: 'view', pin: pinData });
    }
  };

  const handleCloseModal = () => setPinModalState(null);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <MapView
          key={mapKey}
          style={{ flex: 1 }}
          styleURL={styleUrl}
          compassEnabled
          compassPosition={{ bottom: 152, right: 16 }}
          scaleBarEnabled
          scaleBarPosition={{ bottom: 38, left: 12 }}
          onMapLoadingError={handleMapLoadingError}
          onDidFinishLoadingMap={handleMapLoaded}
          onDidFinishRenderingMapFully={handleMapLoaded}
          onDidFinishRenderingFrameFully={mapIssue === 'limited' ? handleMapLoaded : undefined}
          onDidFinishLoadingStyle={handleStyleLoaded}
          onLongPress={handleDropPin}>
          <Camera
            ref={cameraRef}
            maxZoomLevel={MAX_ZOOM}
            defaultSettings={{
              centerCoordinate: [targetCoords.lng, targetCoords.lat],
              zoomLevel,
            }}
          />
          <LocationPuck puckBearingEnabled puckBearing="heading" pulsing={{ isEnabled: true }} />
          <Images images={{ pin }} />
          {pins && (
            <ShapeSource
              id="pins"
              shape={convertPinsToPointCollection(pins)}
              onPress={handleOpenPin}
              cluster>
              <SymbolLayer
                id="pointCount"
                style={{
                  textField: ['get', 'point_count'],
                  textSize: 50,
                  textColor: 'white',
                  textPitchAlignment: 'map',
                }}
              />
              <CircleLayer
                id="clusters"
                belowLayerID="pointCount"
                filter={['has', 'point_count']}
                style={{
                  circlePitchAlignment: 'map',
                  circleColor: 'red',
                  circleRadius: 60,
                  circleOpacity: 0.6,
                  circleStrokeWidth: 2,
                  circleStrokeColor: 'white',
                }}
              />
              <SymbolLayer
                id="pin-icons"
                filter={['!', ['has', 'point_count']]}
                style={{
                  iconImage: 'pin',
                  iconSize: 0.18,
                  iconAllowOverlap: true,
                }}
              />
              <SymbolLayer
                id="pin-labels"
                filter={['!', ['has', 'point_count']]}
                style={{
                  textField: ['get', 'name'],
                  textSize: 14,
                  textColor: '#111',
                  textHaloColor: '#fff',
                  textHaloWidth: 1.6,
                  textHaloBlur: 0.5,
                  textAnchor: 'bottom',
                  textOffset: [0, -2.5], // shift higher above pin
                  textAllowOverlap: false,
                  textOpacity: ['interpolate', ['linear'], ['zoom'], 9, 0, 10, 1],
                }}
              />
            </ShapeSource>
          )}
          {showSearchMarker && searchResult && (
            <ShapeSource
              id="coordinate-search-preview"
              shape={{
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [searchResult.lng, searchResult.lat] },
                properties: {},
              }}>
              <CircleLayer
                id="coordinate-search-marker"
                style={{
                  circleRadius: 10,
                  circleColor: '#235d73',
                  circleStrokeColor: '#fff',
                  circleStrokeWidth: 3,
                }}
              />
            </ShapeSource>
          )}
        </MapView>
        <View pointerEvents="box-none" style={styles.topControls}>
          <CoordinateSearchBar
            input={searchInput}
            onChange={changeSearchInput}
            onSearch={searchCoordinates}
            error={searchError}
            result={searchResult}
            canPreviewOnMap={!!showSearchMarker}
            busy={busy}
            onAddPin={() => {
              if (searchResult && !busy) {
                setPinModalState({ mode: 'create', coords: searchResult, fromSearch: true });
              }
            }}
          />
          {mapIssue && (
            <View style={styles.mapNotice}>
              <Text style={styles.mapNoticeText} accessibilityLiveRegion="polite">
                {mapIssue === 'unavailable'
                  ? 'Map unavailable'
                  : 'Some map details are unavailable'}
              </Text>
              {styleUrl !== OFFLINE_STYLE_URL && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Use downloaded street map"
                  onPress={() => selectStyle(OFFLINE_STYLE_URL)}
                  style={styles.noticeButton}>
                  <Text style={styles.noticeAction}>Use Streets</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Reload map"
                onPress={refreshMap}
                style={styles.noticeButton}>
                <MaterialIcons name="refresh" color="#235d73" size={24} />
              </TouchableOpacity>
            </View>
          )}
        </View>
        {pinModalState?.mode === 'view' && screenIsFocused && (
          <PinModal mode="view" visible pin={pinModalState.pin} onClose={handleCloseModal} />
        )}
        {pinModalState?.mode === 'create' && (
          <PinModal
            mode="create"
            visible
            coords={pinModalState.coords}
            onCreated={pinModalState.fromSearch ? () => setSearchResult(null) : undefined}
            onClose={handleCloseModal}
          />
        )}
        <View style={styles.controlsRight}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Switch map style"
            style={styles.controlButton}
            onPress={() =>
              selectStyle(styleUrl === DEFAULT_STYLE_URL ? OFFLINE_STYLE_URL : DEFAULT_STYLE_URL)
            }>
            <MaterialIcons name="layers" color="black" size={24} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Center on my location"
            style={styles.controlButton}
            onPress={handleCenterOnUser}>
            <MaterialIcons name="my-location" color="black" size={24} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topControls: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    gap: 8,
  },
  mapNotice: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 4,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  mapNoticeText: {
    color: '#304854',
    flex: 1,
    minWidth: 120,
    paddingVertical: 8,
  },
  noticeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 4,
  },
  noticeAction: { color: '#235d73', fontWeight: '700' },
  controlsRight: {
    position: 'absolute',
    bottom: 38,
    right: 12,
    gap: 10,
  },
  controlButton: {
    backgroundColor: '#fff',
    borderRadius: 25,
    padding: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 2,
  },
});
