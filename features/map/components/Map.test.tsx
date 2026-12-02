import React from 'react';
import { Text, TextInput, TouchableOpacity } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { PinModal } from '../../pins/components/PinModal';

import Map from './Map';

const mockSetCamera = jest.fn();

jest.mock('react-native-get-random-values', () => ({}));
jest.mock('@expo/vector-icons', () => ({ MaterialIcons: 'Icon' }));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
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
    locationManager: { stop: jest.fn() },
  },
}));
jest.mock('~/features/pins/hooks/useFetchPins', () => ({ useFetchLocalPins: () => [] }));
jest.mock('~/hooks/RealTimeSync/useTransferState', () => ({
  useTransferState: () => ({ busy: false, setupReady: true }),
}));
jest.mock('~/shared/components/ReconnectButton', () => ({ ReconnectButton: () => null }));
jest.mock('../../pins/components/PinModal', () => ({ PinModal: jest.fn(() => null) }));

let renderer: ReactTestRenderer;
beforeEach(async () => {
  mockSetCamera.mockClear();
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

test('opens Satellite Streets and limits extreme zoom', () => {
  expect(mapView().props.styleURL).toBe('satellite');
  expect(renderer.root.findByType('Camera' as any).props.maxZoomLevel).toBe(20);
});

test('a map loading failure exposes recovery without removing the map or controls', async () => {
  expect(typeof mapView().props.onMapLoadingError).toBe('function');
  await act(async () => mapView().props.onMapLoadingError());
  expect(
    renderer.root.findAllByType(Text).some((node) => node.props.children === 'Map could not load')
  ).toBe(true);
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

test('satellite failures can fall back to the downloaded Streets style', async () => {
  await act(async () => mapView().props.onMapLoadingError());
  await act(async () => {
    renderer.root.findByProps({ accessibilityLabel: 'Use downloaded street map' }).props.onPress();
  });
  expect(mapView().props.styleURL).toBe('streets');
});

const searchInput = () => renderer.root.findByType(TextInput);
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
  await act(async () => renderer.update(<Map initialCoords={{ lat: 0, lng: 103.39 }} />));
  expect(mockSetCamera).toHaveBeenLastCalledWith(
    expect.objectContaining({ centerCoordinate: [103.39, 0] })
  );
  expect(addButton()).toBeUndefined();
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
