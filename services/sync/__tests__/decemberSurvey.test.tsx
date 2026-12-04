/** @jest-environment node */
import { readFileSync } from 'fs';
import { join } from 'path';

import type { Form } from '@assetmapping/shared-types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Checkbox } from 'expo-checkbox';
import React from 'react';
import { Alert, Text, TextInput, TouchableOpacity } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import initSqlJs from 'sql.js/dist/sql-asm.js';

import { forms, syncQueue } from '~/db/schema';
import CheckboxGroup from '~/features/forms/components/CheckboxGroup';
import { FormEditor } from '~/features/forms/components/FormEditor';
import FormSection from '~/features/forms/components/FormSection';
import FutureNeedsSection from '~/features/forms/components/FutureNeedsSection';
import HealthSection from '~/features/forms/components/HealthSection';
import RadioGroup from '~/features/forms/components/RadioGroup';
import { createForm as saveForm, getFormById } from '~/features/forms/services/FormService';
import { db } from '~/services/drizzleDb';

import { finishSetup } from '../transferCoordinator';

import { createPin } from './fixtures';
import { initializeTestDb, resetTestDb } from './testDb';

jest.mock('~/services/drizzleDb', () => require('./testDb'));
jest.mock('~/services/images/ImageManager', () => ({ deleteImagesByFilename: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ MaterialIcons: 'Icon' }));
jest.mock('~/hooks/RealTimeSync/useTransferState', () => ({
  useTransferState: () => ({ busy: false }),
}));

const directory = join(__dirname, '../../../drizzle');

let renderer: ReactTestRenderer;
let client: QueryClient;
beforeAll(initializeTestDb);
beforeEach(async () => {
  resetTestDb();
  finishSetup();
  await createPin({ id: 'parent', name: 'Test pin', lat: 1, lng: 2 });
  client = new QueryClient({ defaultOptions: { mutations: { retry: false, gcTime: Infinity } } });
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(async () => {
  if (renderer) await act(async () => renderer.unmount());
  client.clear();
  jest.restoreAllMocks();
});

async function mount(selectedForm: Form | null = null) {
  await act(async () => {
    renderer = create(
      <QueryClientProvider client={client}>
        <FormEditor pinId="parent" selectedForm={selectedForm} isEditing onClose={jest.fn()} />
      </QueryClientProvider>
    );
  });
}

async function openSection(title: string) {
  await act(async () => {
    renderer.root
      .findAll((node) => node.type === FormSection && node.props.title === title)[0]
      .props.onPress();
  });
}

async function tick(group: typeof CheckboxGroup | typeof RadioGroup, name: string, label: string) {
  const node = renderer.root.findAll((n) => n.type === group && n.props.name === name)[0];
  const labels = node.findAllByType(Text).map((text) => text.props.children);
  await act(async () => {
    node.findAllByType(Checkbox)[labels.indexOf(label)].props.onValueChange(true);
  });
}

async function save() {
  await act(async () => {
    const button = renderer.root
      .findAllByType(TouchableOpacity)
      .find((node) => node.findAllByProps({ name: 'save' }).length > 0)!;
    await button.props.onPress();
  });
}

test('December migration adds the new answer columns without touching saved forms', async () => {
  const SQL = await initSqlJs();
  const sqlite = new SQL.Database();
  const journal = JSON.parse(readFileSync(join(directory, 'meta/_journal.json'), 'utf8'));
  const upgrade = journal.entries.find((entry: { tag: string }) =>
    entry.tag.includes('december_2026_survey')
  );
  expect(upgrade).toBeDefined();
  for (const entry of journal.entries.filter((entry: { idx: number }) => entry.idx < upgrade.idx)) {
    sqlite.run(readFileSync(join(directory, `${entry.tag}.sql`), 'utf8'));
  }
  sqlite.run(`INSERT INTO pins (id, createdAt, lat, lng, name) VALUES ('p', 1, 12, 103, 'Old')`);
  sqlite.run(
    `INSERT INTO forms (id, createdAt, pinId, villageId, name, conflictHealthcareAccess, pressingHealthNeed) VALUES ('f', 1, 'p', 'A1', 'Patient', 'Kept', 'Clean water')`
  );
  sqlite.run(readFileSync(join(directory, `${upgrade.tag}.sql`), 'utf8'));

  const columns = sqlite.exec('PRAGMA table_info(forms)')[0].values.map((row: unknown[]) => row[1]);
  expect(columns).toEqual(
    expect.arrayContaining(['mostImpactfulConditionDescription', 'unsafeWaterHealthProblems'])
  );
  expect(
    sqlite.exec(
      'SELECT conflictHealthcareAccess, pressingHealthNeed, mostImpactfulConditionDescription FROM forms'
    )[0].values
  ).toEqual([['Kept', 'Clean water', null]]);
  sqlite.close();
});

test('new questions save, and display labels store the existing answer values', async () => {
  await mount();

  await openSection('A: General Health');
  await tick(CheckboxGroup, 'longTermConditions', 'Eye / Visual Acuity');
  await act(async () => {
    renderer.root.findByType(HealthSection).props.handleChange('mostImpactfulConditionDescription')(
      'Back pain stops me working'
    );
  });

  await openSection('D: Water');
  await tick(CheckboxGroup, 'unsafeWaterHealthProblems', 'Diarrhoea');

  await openSection('E: Future Health Needs');
  await act(async () => {
    const { handleChange } = renderer.root.findByType(FutureNeedsSection).props;
    handleChange('currentHealthConcern')('Back pain');
    handleChange('futureHealthSupportRequested')('More screenings');
  });
  await save();

  const saved = await getFormById(db.select().from(forms).all()[0].id);
  expect(saved).toMatchObject({
    questionnaireVersion: 'dec-2026',
    // The pin's household code, never the collection date.
    householdNumber: 'Test pin',
    longTermConditions: ['Eye/Visual Acuity'],
    mostImpactfulConditionDescription: 'Back pain stops me working',
    unsafeWaterHealthProblems: ['Diarrhoea'],
    currentHealthConcern: 'Back pain',
    futureHealthSupportRequested: 'More screenings',
  });
  expect(saved!.pressingHealthNeed || null).toBeNull();
});

test('"No, don\'t have" and "I\'m not sure" cannot be combined with other answers', async () => {
  await mount();
  const selected = (name: string) =>
    renderer.root.findAll((n) => n.type === CheckboxGroup && n.props.name === name)[0].props.values[
      name
    ];

  await openSection('A: General Health');
  await tick(CheckboxGroup, 'longTermConditions', 'Hypertension');
  await tick(CheckboxGroup, 'longTermConditions', "No, don't have");
  expect(selected('longTermConditions')).toEqual(['No, do not have']);
  await tick(CheckboxGroup, 'longTermConditions', 'Diabetes Mellitus');
  expect(selected('longTermConditions')).toEqual(['Diabetes Mellitus']);

  await openSection('D: Water');
  await tick(CheckboxGroup, 'unsafeWaterTypes', 'Rainwater');
  await tick(CheckboxGroup, 'unsafeWaterTypes', "I'm not sure");
  expect(selected('unsafeWaterTypes')).toEqual(["I'm not sure"]);
});

test('changing the doctor answer to No hides the clinic and clears it from the queued form', async () => {
  await mount();
  await openSection('A: General Health');
  const whereBoxes = () =>
    renderer.root.findAll(
      (node) => node.type === TextInput && node.props.placeholder === 'Where? (Verbal response)'
    );
  expect(whereBoxes()).toHaveLength(0);

  await tick(RadioGroup, 'knowWhereToFindDoctor', 'Yes');
  expect(whereBoxes()).toHaveLength(1);
  await act(async () => whereBoxes()[0].props.onChangeText('Local clinic'));
  await tick(RadioGroup, 'knowWhereToFindDoctor', 'No');
  expect(whereBoxes()).toHaveLength(0);
  await save();

  const { payload } = db
    .select()
    .from(syncQueue)
    .all()
    .find((row) => row.entityType === 'form')!;
  expect(JSON.parse(payload)).toMatchObject({
    knowWhereToFindDoctor: 'no',
    otherKnowWhereToFindDoctor: null,
  });
});

test.each([
  ["Yes, but I don't use it", "I don't know how to use it"],
  ['Yes, and I use it', null],
])('the poverty-card follow-up saves only when relevant (%s)', async (answer, reason) => {
  await mount();
  await openSection('A: General Health');
  const reasonBoxes = () =>
    renderer.root.findAll(
      (node) =>
        node.type === TextInput &&
        node.props.accessibilityLabel === 'Reason for not using the poverty card'
    );
  expect(reasonBoxes()).toHaveLength(0);

  await tick(RadioGroup, 'povertyCardSchemeAwareness', "Yes, but I don't use it");
  await act(async () => reasonBoxes()[0].props.onChangeText("I don't know how to use it"));
  await tick(RadioGroup, 'povertyCardSchemeAwareness', answer);
  expect(reasonBoxes()).toHaveLength(reason === null ? 0 : 1);
  await save();

  const saved = await getFormById(db.select().from(forms).all()[0].id);
  expect(saved!.povertyCardNonUseReasons).toBe(reason);
});

test('editing an older form keeps answers to questions no longer asked', async () => {
  const old = await saveForm({
    pinId: 'parent',
    name: 'Earlier visit',
    villageId: 'A1',
    age: 40,
    conflictHealthcareAccess: 'Roads were closed',
    knowWhereToFindDoctor: 'no',
    otherKnowWhereToFindDoctor: 'Previously recorded clinic',
    povertyCardNonUseReasons: 'Previously recorded reason',
  } as Parameters<typeof saveForm>[0]);
  await mount((await getFormById(old.id))!);
  await save();

  const saved = await getFormById(old.id);
  expect(saved).toMatchObject({
    age: 40,
    conflictHealthcareAccess: 'Roads were closed',
    otherKnowWhereToFindDoctor: 'Previously recorded clinic',
    povertyCardNonUseReasons: 'Previously recorded reason',
  });
  // Older forms are never relabelled as December forms.
  expect(saved!.questionnaireVersion ?? null).toBeNull();
  expect(saved!.householdNumber).not.toBe('Test pin');
});
