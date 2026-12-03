import { View, Text, StyleSheet, TextInput } from 'react-native';

import { FormValues } from '../types/';

import CheckboxGroup from './CheckboxGroup';
import RadioGroup from './RadioGroup';

interface WaterSectionProps {
  values: FormValues;
  setFieldValue: (field: keyof FormValues, value: FormValues[keyof FormValues]) => void;
  handleChange: (field: keyof FormValues) => (value: string) => void;
  disabled?: boolean;
}

export default function WaterSection({
  values,
  setFieldValue,
  handleChange,
  disabled = false,
}: WaterSectionProps) {
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.question}>
        Where do you get water for daily use? (Select all that apply)
      </Text>
      <CheckboxGroup
        name="waterSources"
        options={[
          'Boiled water',
          'Filtered water',
          'Bottled water',
          'Rainwater',
          'Lake water',
          { label: 'Other', value: 'Others' },
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherWaterSources"
        otherValue={values.otherWaterSources ?? undefined}
        onOtherChange={handleChange('otherWaterSources')}
        disabled={disabled}
      />

      <Text style={styles.question}>
        What kinds of water do you think are NOT safe for drinking? (Select all that apply)
      </Text>
      <CheckboxGroup
        name="unsafeWaterTypes"
        options={[
          'Unboiled water',
          'Rainwater',
          'Lake water',
          { label: 'Water with visible dirt', value: 'Water with visible dirt or debris' },
          {
            label: 'Water stored in open container',
            value: 'Water stored in an open container for a long time',
          },
          { label: 'Unclean water is safe', value: 'Unclean water is safe to drink' },
          { label: "I'm not sure", value: "I'm not sure", exclusive: true },
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherUnsafeWaterTypes"
        otherValue={values.otherUnsafeWaterTypes ?? undefined}
        onOtherChange={handleChange('otherUnsafeWaterTypes')}
        disabled={disabled}
      />
      <Text style={styles.note}>Poster can be added here: Hydration</Text>

      <Text style={styles.question}>
        Which of the following health problems can be caused by drinking unclean water? (Select all
        that apply)
      </Text>
      <CheckboxGroup
        name="unsafeWaterHealthProblems"
        options={[
          'Stomachache',
          'Diarrhoea',
          'Vomiting',
          'Fever',
          'Headache',
          'Toothache',
          'I do not know',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherUnsafeWaterHealthProblems"
        otherValue={values.otherUnsafeWaterHealthProblems ?? undefined}
        onOtherChange={handleChange('otherUnsafeWaterHealthProblems')}
        disabled={disabled}
      />

      <Text style={styles.question}>
        Apart from health problems, what other difficulties, if any, do you think drinking unsafe
        water can cause for individuals and families?
      </Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        placeholder="Your answer"
        value={values.unsafeWaterOtherDifficulties ?? ''}
        onChangeText={handleChange('unsafeWaterOtherDifficulties')}
        multiline
        editable={!disabled}
      />

      <Text style={styles.question}>Do you know what water filters are?</Text>
      <RadioGroup
        name="waterFilterAwareness"
        options={[
          { label: 'Yes', value: 'yes' },
          { label: 'No', value: 'no' },
        ]}
        values={values}
        setFieldValue={setFieldValue}
        disabled={disabled}
      />

      <Text style={styles.question}>
        Have you used it before? (If yes, how has the experience been and do you experience any
        difficulties in using or maintaining it? If no, would you be open to trying it out)
      </Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        placeholder="Your answer"
        value={values.waterFilterExperience ?? ''}
        onChangeText={handleChange('waterFilterExperience')}
        multiline
        editable={!disabled}
      />

      <Text style={styles.question}>
        If no, what prevents your household from using a water filter?
      </Text>
      <CheckboxGroup
        name="waterFilterNonUseReasons"
        options={[
          'Too expensive',
          "Don't know where to obtain one",
          "Don't know how to use one",
          "Don't think one is necessary",
          'Prefer other ways of treating water',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherWaterFilterNonUseReasons"
        otherValue={values.otherWaterFilterNonUseReasons ?? undefined}
        onOtherChange={handleChange('otherWaterFilterNonUseReasons')}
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
  multilineInput: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
});
