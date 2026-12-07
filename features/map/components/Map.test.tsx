import { useIsFocused } from '@react-navigation/native';
import { ExpoRoot, Tabs } from 'expo-router';
import { inMemoryContext } from 'expo-router/build/testing-library/context-stubs';
import React from 'react';
import { Alert, Text, TextInput, TouchableOpacity } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import PinsScreen from '~/app/(tabs)/index';
import MapScreen from '~/app/(tabs)/map';

import type { PinCard } from '../../pins/components/PinCard';
import { PinModal } from '../../pins/components/PinModal';

import Map from './Map';

const mockSetCamera = jest.fn();
const mockGetLastKnownLocation = jest.fn();

jest.mock('react-native-get-random-values', () => ({}));
jest.mock('@expo/vector-icons', () => ({ MaterialIcons: 'Icon' }));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useIsFocused: jest.fn(),
}));
jest.mock('expo-linking', () => ({
  ...jest.requireActual('expo-linking'),
  createURL: (path: string) => `sotheaassets://${path}`,
  resolveScheme: () => 'sotheaassets',
  addEventListener: () => ({ remove: jest.fn() }),
}));
jest.mock('@rnmapbox/maps', () => ({
  Camera: (() => {
    const react = jest.requireActual<typeof React>('react');
    return react.forwardRef<{ setCamera: typeof mockSetCamera }, object>(
      function MockCamera(props, ref) {
        react.useImperativeHandle(ref, () => ({ setCamera: mockSetCamera }));
        return react.createElement('Camera', props);
      }
    );
  })(),
  CircleLayer: 'CircleLayer',
  Images: 'Images',
  LocationPuck: 'LocationPuck',
  MapView: 'MapView',
  ShapeSource: 'ShapeSource',
  SymbolLayer: 'SymbolLayer',
}));
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: async () => ({ status: 'denied' }),
}));
jest.mock('~/services/mapbox', () => ({
  __esModule: true,
  default: {
    StyleURL: { Street: 'streets', SatelliteStreet: 'satellite', Outdoors: 'outdoors' },
    locationManager: { stop: jest.fn(), getLastKnownLocation: () => mockGetLastKnownLocation() },
  },
}));
const mockPins = [
  { id: 'a', name: 'A', cityVillage: 'Svay Sor', lat: 12.8, lng: 103.3 },
  { id: 'b', name: 'B', cityVillage: 'Svay Sor', lat: 12.9, lng: 103.5 },
];
jest.mock('~/features/pins/hooks/useFetchPins', () => ({ useFetchLocalPins: () => mockPins }));
jest.mock('~/features/pins/components/VillageDropdown', () => ({ VillageDropdown: () => null }));
jest.mock('~/shared/components/ui/SwipeableCard', () => ({ closeCurrentSwipeable: jest.fn() }));
jest.mock('~/features/pins/components/PinCard', () => ({
  PinCard: ({ pin, onNavigateToMap }: React.ComponentProps<typeof PinCard>) => {
    const react = jest.requireActual<typeof React>('react');
    const { TouchableOpacity } = jest.requireActual<typeof import('react-native')>('react-native');
    return react.createElement(TouchableOpacity, {
      testID: `open-map-${pin.id}`,
      onPress: () => onNavigateToMap?.(pin),
    });
  },
}));
jest.mock('~/hooks/RealTimeSync/useTransferState', () => ({
  useTransferState: () => ({ busy: false, setupReady: true }),
}));
jest.mock('../../pins/components/PinModal', () => ({ PinModal: jest.fn(() => null) }));

let renderer: ReactTestRenderer;
beforeEach(async () => {
  jest.mocked(useIsFocused).mockReturnValue(true);
  mockSetCamera.mockClear();
  mockGetLastKnownLocation.mockReset();
  jest.mocked(PinModal).mockClear();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await act(async () => {
    renderer = create(<Map />);
  });
});
afterEach(async () => {
  await act(async () => renderer.unmount());
  jest.restoreAllMocks();
});
const mapView = () => renderer.root.findByType('MapView' as any);
const showsNotice = (message: string) =>
  renderer.root.findAllByType(Text).some((node) => node.props.children === message);

test('opens Satellite Streets and limits extreme zoom', () => {
  expect(mapView().props.styleURL).toBe('satellite');
  expect(renderer.root.findByType('Camera' as any).props.maxZoomLevel).toBe(20);
  expect(renderer.root.findAllByProps({ accessibilityLabel: 'Refresh map' })).toHaveLength(0);
  expect(renderer.root.findAllByProps({ accessibilityLabel: 'Reload map' })).toHaveLength(0);
});

test('a map loading failure exposes recovery without removing the map or controls', async () => {
  expect(typeof mapView().props.onMapLoadingError).toBe('function');
  await act(async () => mapView().props.onMapLoadingError());
  expect(showsNotice('Map unavailable')).toBe(true);
  expect(mapView()).toBeTruthy();
  const before = renderer.root.findByType('Camera' as any);
  await act(async () => {
    renderer.root.findByProps({ accessibilityLabel: 'Reload map' }).props.onPress();
  });
  expect(renderer.root.findByType('Camera' as any)).not.toBe(before);
  expect(renderer.root.findAllByType(TouchableOpacity).length).toBeGreaterThan(0);
});

test('layer control switches to Streets and back to Satellite Streets', async () => {
  await act(async () => {
    renderer.root
      .findAllByType(TouchableOpacity)
      .find((node) => node.findAllByProps({ name: 'layers' }).length > 0)!
      .props.onPress();
  });
  expect(mapView().props.styleURL).toBe('streets');
  await act(async () => {
    renderer.root
      .findAllByType(TouchableOpacity)
      .find((node) => node.findAllByProps({ name: 'layers' }).length > 0)!
      .props.onPress();
  });
  expect(mapView().props.styleURL).toBe('satellite');
});

test('an iOS location update without coordinates keeps the map open', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  mockGetLastKnownLocation.mockResolvedValue({ coords: { heading: 90 } });
  mockSetCamera.mockClear();
  await act(async () =>
    renderer.root.findByProps({ accessibilityLabel: 'Center on my location' }).props.onPress()
  );
  expect(alert).toHaveBeenCalledWith('Location not ready', expect.any(String));
  expect(mockSetCamera).not.toHaveBeenCalled();
});

test('satellite failures can fall back to the downloaded Streets style', async () => {
  await act(async () => mapView().props.onMapLoadingError());
  await act(async () => {
    renderer.root.findByProps({ accessibilityLabel: 'Use downloaded street map' }).props.onPress();
  });
  expect(mapView().props.styleURL).toBe('streets');
});

const offlineStyleError = {
  error:
    "Failed to load style 'mapbox://styles/mapbox/satellite-streets-v11': Online connectivity is disabled.",
};

test('an offline Satellite style failure switches once to Streets and ignores the old map events', async () => {
  await search('12.83, 103.39');
  const oldMap = mapView().props;
  await act(async () => oldMap.onMapLoadingError(offlineStyleError));
  expect(mapView().props.styleURL).toBe('streets');
  expect(addButton()).toBeTruthy();

  await act(async () => oldMap.onMapLoadingError(offlineStyleError));
  expect(showsNotice('Map unavailable')).toBe(false);
  await act(async () =>
    mapView().props.onMapLoadingError({
      error:
        "Failed to load style 'mapbox://styles/mapbox/streets-v11': Online connectivity is disabled.",
    })
  );
  expect(mapView().props.styleURL).toBe('streets');
  expect(showsNotice('Map unavailable')).toBe(true);
  expect(addButton()).toBeTruthy();
});

test.each([
  { error: 'Failed to load tile: Online connectivity is disabled.', tileId: 'x:1 y:2 z:18' },
  { error: 'Failed to load tile: Online connectivity is disabled.' },
  { error: 'Failed to load icon set: Online connectivity is disabled.' },
])('resource errors show limited coverage while preserving the active style', async (event) => {
  await act(async () => mapView().props.onMapLoadingError(event));
  expect(mapView().props.styleURL).toBe('satellite');
  expect(showsNotice('Some map details are unavailable')).toBe(true);
  expect(showsNotice('Map unavailable')).toBe(false);

  await act(async () => mapView().props.onDidFinishLoadingStyle());
  await act(async () => mapView().props.onDidFinishLoadingMap());
  expect(showsNotice('Some map details are unavailable')).toBe(false);
});

test('an unexpected error after the style is loaded does not mark the entire map unavailable', async () => {
  await act(async () => mapView().props.onDidFinishLoadingStyle());
  await act(async () => mapView().props.onMapLoadingError());
  expect(showsNotice('Some map details are unavailable')).toBe(true);
  expect(showsNotice('Map unavailable')).toBe(false);
});

const searchInput = () =>
  renderer.root
    .findAllByType(TextInput)
    .find((input) => input.props.accessibilityLabel === 'Search coordinates')!;
const addButton = () => renderer.root.findAllByProps({ accessibilityLabel: 'Add pin here' })[0];

async function search(value: string) {
  await act(async () => searchInput().props.onChangeText(value));
  await act(async () => searchInput().props.onSubmitEditing());
}

test('search centers on the current Streets pack and opens the create form only on request', async () => {
  await search(`12°49'48"N 103°23'24"E`);
  expect(mockSetCamera).toHaveBeenLastCalledWith(
    expect.objectContaining({ centerCoordinate: [103.39, 12.83] })
  );
  expect(PinModal).not.toHaveBeenCalled();
  await act(async () => addButton().props.onPress());
  const modal = jest.mocked(PinModal).mock.calls.at(-1)![0];
  expect(modal).toMatchObject({ mode: 'create', coords: { lat: 12.83, lng: 103.39 } });
  await act(async () => modal.onClose());
  expect(addButton()).toBeTruthy();
});

test('keeps exact coordinates available to save when the map cannot load', async () => {
  await act(async () => mapView().props.onMapLoadingError());
  await search('12.83012345, 103.39012345');
  await act(async () => addButton().props.onPress());
  const modal = jest.mocked(PinModal).mock.calls.at(-1)![0];
  expect(modal).toMatchObject({
    mode: 'create',
    coords: { lat: 12.83012345, lng: 103.39012345 },
  });
  if (modal.mode !== 'create') throw new Error('Expected the create pin form');
  await act(async () => modal.onCreated?.());
  expect(addButton()).toBeUndefined();
  expect(renderer.root.findByType('Camera' as any).props.defaultSettings.centerCoordinate).toEqual([
    103.39012345, 12.83012345,
  ]);
});

test('editing or submitting invalid input removes the previous add-pin action', async () => {
  await search('12.83, 103.39');
  expect(addButton()).toBeTruthy();
  await act(async () => searchInput().props.onChangeText('12.83, 190'));
  expect(addButton()).toBeUndefined();
  await act(async () => searchInput().props.onSubmitEditing());
  expect(
    renderer.root.findAllByType(Text).some((node) => /Latitude must be/.test(node.props.children))
  ).toBe(true);
  expect(PinModal).not.toHaveBeenCalled();
});

test('reapplies the searched center after switching to downloaded Streets', async () => {
  await search('12.83, 103.39');
  await act(async () => mapView().props.onMapLoadingError());
  await act(async () =>
    renderer.root.findByProps({ accessibilityLabel: 'Use downloaded street map' }).props.onPress()
  );
  mockSetCamera.mockClear();
  await act(async () => mapView().props.onDidFinishLoadingStyle());
  expect(mockSetCamera).toHaveBeenLastCalledWith(
    expect.objectContaining({ centerCoordinate: [103.39, 12.83] })
  );
  expect(addButton()).toBeTruthy();
});

test('opening an existing pin on the map replaces the earlier search target, including zero', async () => {
  await search('12.83, 103.39');
  await act(async () =>
    renderer.update(<Map pinFocus={{ coordinates: { lat: 0, lng: 103.39 }, requestId: 'pin-a' }} />)
  );
  expect(mockSetCamera).toHaveBeenLastCalledWith(
    expect.objectContaining({ centerCoordinate: [103.39, 0] })
  );
  expect(addButton()).toBeUndefined();
});

function TestTabs() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ navigation, state }) => (
        <>
          {state.routes.map(({ key, name, params }) => (
            <TouchableOpacity
              key={key}
              testID={`tab-${name}`}
              onPress={() => navigation.navigate(name, params)}
            />
          ))}
        </>
      )}
    />
  );
}

test('Open Map recenters on each pin request while switching tabs preserves the map position', async () => {
  jest
    .mocked(useIsFocused)
    .mockImplementation(jest.requireActual('@react-navigation/native').useIsFocused);
  const context = inMemoryContext({
    '(tabs)/_layout': TestTabs,
    '(tabs)/index': PinsScreen,
    '(tabs)/map': MapScreen,
  });
  await act(async () => {
    renderer.update(<ExpoRoot context={context} location={new URL('sotheaassets:///')} />);
  });
  const press = (testID: string) =>
    act(async () => renderer.root.findAllByProps({ testID })[0].props.onPress());

  try {
    await press('open-map-a');
    expect(mockSetCamera).toHaveBeenLastCalledWith(
      expect.objectContaining({ centerCoordinate: [103.3, 12.8] })
    );
    await search('12.83, 103.39');
    expect(mockSetCamera).toHaveBeenLastCalledWith(
      expect.objectContaining({ centerCoordinate: [103.39, 12.83], animationDuration: 600 })
    );

    await press('tab-index');
    mockSetCamera.mockClear();
    await press('tab-map');
    expect(mockSetCamera).not.toHaveBeenCalled();

    await press('tab-index');
    await press('open-map-a');
    expect(mockSetCamera).toHaveBeenCalledTimes(1);
    expect(mockSetCamera).toHaveBeenLastCalledWith(
      expect.objectContaining({ centerCoordinate: [103.3, 12.8] })
    );
    await press('tab-index');
    mockSetCamera.mockClear();
    await press('open-map-b');
    expect(mockSetCamera).toHaveBeenCalledTimes(1);
    expect(mockSetCamera).toHaveBeenLastCalledWith(
      expect.objectContaining({
        centerCoordinate: [103.5, 12.9],
        animationMode: 'moveTo',
        animationDuration: 0,
      })
    );
  } finally {
    await press('tab-index');
  }
});

test('long pressing on a zero coordinate still opens the create pin form', async () => {
  await act(async () =>
    mapView().props.onLongPress({ geometry: { type: 'Point', coordinates: [0, 12.83] } })
  );
  expect(jest.mocked(PinModal).mock.calls.at(-1)![0]).toMatchObject({
    mode: 'create',
    coords: { lat: 12.83, lng: 0 },
  });
});
