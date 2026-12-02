import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Alert, TextInput } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { ApiUrlConfiguration } from '~/features/sync/components/ApiUrlConfiguration';
import { request, resetApiBaseUrlCache } from '~/services/api/client';
import { getApiUrl, setApiUrl } from '~/services/apiUrl';
import { Button } from '~/shared/components/ui/Button';

import { finishSetup } from '../transferCoordinator';

jest.mock('~/hooks/RealTimeSync/useTransferState', () => ({
  useTransferState: () => ({ busy: false }),
}));
const originalSocket = global.WebSocket;
const connectSocket = jest.fn();
let renderer: ReactTestRenderer;
beforeEach(async () => {
  connectSocket.mockClear();
  global.WebSocket = connectSocket as unknown as typeof WebSocket;
  resetApiBaseUrlCache();
  finishSetup();
  await AsyncStorage.clear();
  await setApiUrl('https://old.example.test');
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest
    .spyOn(global, 'fetch')
    .mockRejectedValue(new Error('Saving configuration must not transfer data'));
});
afterEach(async () => {
  if (renderer) await act(async () => renderer.unmount());
  global.WebSocket = originalSocket;
  jest.restoreAllMocks();
});
async function save(url: string) {
  await act(async () => {
    renderer = create(<ApiUrlConfiguration />);
  });
  await act(async () => {
    renderer.root.findByType(TextInput).props.onChangeText(url);
  });
  await act(async () => {
    await renderer.root.findByType(Button).props.onPress();
  });
}

test('pasted whitespace is normalized and saving opens no server connection', async () => {
  await save('  https://new.example.test/  ');
  expect(await getApiUrl()).toBe('https://new.example.test');
  expect(connectSocket).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

test('the next manual request uses the newly saved URL even when the old URL was cached', async () => {
  jest.mocked(fetch).mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, data: [] }),
  } as Response);
  await request('/api/pins');
  expect(fetch).toHaveBeenLastCalledWith('https://old.example.test/api/pins', expect.anything());

  await save('https://new.example.test');
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(connectSocket).not.toHaveBeenCalled();
  await request('/api/pins');
  expect(fetch).toHaveBeenLastCalledWith('https://new.example.test/api/pins', expect.anything());
});

test.each(['https://', 'ftp://new.example.test', 'not a URL'])(
  'invalid URL %s is not persisted or connected',
  async (value) => {
    await save(value);
    expect(await getApiUrl()).toBe('https://old.example.test');
    expect(connectSocket).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith('Invalid URL', expect.any(String));
  }
);
