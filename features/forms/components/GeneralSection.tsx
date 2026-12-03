import { View, Text, TextInput, StyleSheet } from 'react-native';

import { FormValues } from '../types';

import RadioGroup from './RadioGroup';

interface GeneralSectionProps {
  values: FormValues;
  setFieldValue: (field: keyof FormValues, value: FormValues[keyof FormValues]) => void;
  handleChange: (field: keyof FormValues) => (value: string) => void;
  errors: Partial<Record<keyof FormValues, string>>;
  touched: Partial<Record<keyof FormValues, boolean>>;
  // Village and household code belong to the pin; the form only displays them.
  pinVillage?: string | null;
  householdCode?: string | null;
  disabled?: boolean;
}

export default function GeneralSection({
  values,
  setFieldValue,
  handleChange,
  errors,
  touched,
  pinVillage,
  householdCode,
  disabled = false,
}: GeneralSectionProps) {
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.question}>What is your name?</Text>
      <TextInput
        style={styles.input}
        onChangeText={handleChange('name')}
        value={values.name ?? ''}
        placeholder="Name"
        editable={!disabled}
      />

      <Text style={styles.question}>What is your gender?</Text>
      <RadioGroup
        name="gender"
        options={[
          { label: 'Male', value: 'Male' },
          { label: 'Female', value: 'Female' },
        ]}
        values={values}
        setFieldValue={setFieldValue}
        disabled={disabled}
      />

      <Text style={styles.question}>How old are you this year?</Text>
      <TextInput
        style={styles.input}
        onChangeText={(value) => setFieldValue('age', value.trim() === '' ? null : Number(value))}
        value={values.age === null || values.age === undefined ? '' : String(values.age)}
        placeholder="Age"
        keyboardType="number-pad"
        editable={!disabled}
      />

      <Text style={styles.question}>Village (from the pin)</Text>
      <Text style={styles.readOnly}>{pinVillage || 'Not set on the pin'}</Text>
      <Text style={styles.note}>Edit the pin to change the village.</Text>

      <Text style={styles.question}>What is your household number?</Text>
      <Text style={styles.readOnly}>{householdCode || values.householdNumber || 'Not set'}</Text>
      <Text style={styles.note}>The pin&apos;s household code is saved with this form.</Text>

      <Text style={styles.question}>Date of data collection*</Text>
      <TextInput
        style={styles.input}
        onChangeText={handleChange('dataCollectionDate')}
        value={values.dataCollectionDate ?? ''}
        placeholder="e.g. 12 December 2026"
        editable={!disabled}
      />
      {errors.dataCollectionDate && touched.dataCollectionDate && (
        <Text style={styles.error}>{errors.dataCollectionDate}</Text>
      )}

      <Text style={styles.question}>
        Are you able to physically attend our health screening in December? (Only put NO if patient
        REQUIRES HEALTH SCREENING AND has MOBILITY ISSUES) (Ask if relevant)
      </Text>
      <Text style={styles.note}>
        Note: Only 6-8 home visits possible. Don&apos;t promise we can visit them.
      </Text>
      <RadioGroup
        name="canAttendHealthScreening"
        options={[
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ]}
        values={values}
        setFieldValue={setFieldValue}
        disabled={disabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  question: {
    fontSize: 16,
    fontWeight: '500',
    marginVertical: 6,
    color: '#333',
  },
  readOnly: {
    fontSize: 16,
    color: '#111',
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: '#f4f4f5',
    borderRadius: 4,
  },
  note: {
    fontSize: 14,
    fontStyle: 'italic',
    color: '#666',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 8,
    marginVertical: 6,
    borderRadius: 4,
    minHeight: 40,
  },
  error: {
    color: 'red',
    marginBottom: 8,
  },
});
