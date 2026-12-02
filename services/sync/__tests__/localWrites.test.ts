/** @jest-environment node */
import { forms, pins, syncQueue } from '~/db/schema';
import { updateForm, deleteForm } from '~/features/forms/services/FormService';
import { createPin as savePin, deletePin, updatePin } from '~/features/pins/services/PinService';
import { db } from '~/services/drizzleDb';

import { assertLocalWritesAllowed, finishSetup, runTransfer } from '../transferCoordinator';

import { createForm, createPin } from './fixtures';
import { initializeTestDb, resetTestDb } from './testDb';

jest.mock('~/services/drizzleDb', () => require('./testDb'));
jest.mock('~/services/images/ImageManager', () => ({ deleteImagesByFilename: jest.fn() }));

const pin = { id: 'pin-1', name: 'A1', lat: 1, lng: 2 };
const pinDetails = {
  address: '',
  cityVillage: 'Srae Ou',
  description: '',
  type: 'normal',
  images: [],
};

beforeAll(initializeTestDb);
beforeEach(() => {
  jest.useFakeTimers();
  resetTestDb();
  finishSetup();
});
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

test('transfers exclude overlapping transfers and stale editor writes', async () => {
  await createPin(pin);
  const form = await createForm({
    pinId: pin.id,
    name: 'Patient',
    villageId: '',
  });
  let release!: () => void;
  const transfer = runTransfer(
    'upload',
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      })
  );
  expect(assertLocalWritesAllowed).toThrow();
  await expect(createPin(pin)).rejects.toThrow();
  await expect(updatePin(pin.id, { name: 'Changed during upload' })).rejects.toThrow();
  await expect(deletePin(pin.id)).rejects.toThrow();
  await expect(createForm({ pinId: pin.id, name: 'Another', villageId: '' })).rejects.toThrow();
  await expect(updateForm(form.id, { name: 'Changed during upload' })).rejects.toThrow();
  await expect(deleteForm(form.id)).rejects.toThrow();
  await expect(runTransfer('clear', async () => {})).rejects.toThrow();
  release();
  await transfer;
  expect(assertLocalWritesAllowed).not.toThrow();
});

test('editing an unsent pin preserves its create operation', async () => {
  await createPin(pin);
  await updatePin(pin.id, { name: 'A2' });
  expect(db.select().from(syncQueue).all()).toEqual([
    expect.objectContaining({ operation: 'create', payload: expect.stringContaining('A2') }),
  ]);
});

test('saving searched coordinates keeps the exact pair in one local pin and one pending upload', async () => {
  const coordinates = { lat: 0, lng: -103.123456789 };
  await savePin({
    id: 'search-pin',
    name: 'Searched location',
    ...pinDetails,
    ...coordinates,
  });
  expect(db.select().from(pins).all()).toEqual([
    expect.objectContaining({ id: 'search-pin', ...coordinates }),
  ]);
  const rows = db.select().from(syncQueue).all();
  expect(rows).toEqual([
    expect.objectContaining({ entityId: 'search-pin', status: 'pending', operation: 'create' }),
  ]);
  expect(JSON.parse(rows[0].payload)).toMatchObject(coordinates);
});

test('rejects coordinates outside the valid range without saving or queuing a pin', async () => {
  await expect(savePin({ ...pin, ...pinDetails, lat: 91 })).rejects.toThrow(/coordinate/i);
  expect(db.select().from(pins).all()).toHaveLength(0);
  expect(db.select().from(syncQueue).all()).toHaveLength(0);
});

test('saving a form on an unsent pin retains parent create', async () => {
  await createPin(pin);
  await createForm({ pinId: pin.id, name: 'Patient', villageId: '' });
  expect(db.select().from(forms).all()).toHaveLength(1);
  expect(db.select().from(syncQueue).all()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ entityType: 'pin', operation: 'create' }),
      expect.objectContaining({ entityType: 'form', operation: 'create' }),
    ])
  );
});

test.each([undefined, null, '', ['pin-1']])(
  'invalid parent ID %s fails before any form or queue write',
  async (pinId) => {
    await expect(
      createForm({
        pinId: pinId as unknown as string,
        name: 'Test',
        villageId: '',
      })
    ).rejects.toThrow(/reopen.*pin/i);
    expect(db.select().from(forms).all()).toHaveLength(0);
    expect(db.select().from(syncQueue).all()).toHaveLength(0);
  }
);

test('queue insert failure rolls back the local pin save', async () => {
  db.run(
    "CREATE TRIGGER fail_queue BEFORE INSERT ON sync_queue BEGIN SELECT RAISE(ABORT, 'queue failed'); END"
  );
  await expect(createPin(pin)).rejects.toThrow('queue failed');
  expect(db.select().from(pins).all()).toHaveLength(0);
});

test('deleting a never-uploaded pin cancels its child records and operations', async () => {
  await createPin(pin);
  await createForm({ pinId: pin.id, name: 'Patient', villageId: '' });
  await deletePin(pin.id);
  expect(db.select().from(pins).all()).toHaveLength(0);
  expect(db.select().from(forms).all()).toHaveLength(0);
  expect(db.select().from(syncQueue).all()).toHaveLength(0);
});
