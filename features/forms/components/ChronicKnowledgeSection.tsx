import { View, Text, StyleSheet, TextInput } from 'react-native';

import { FormValues } from '../types';

import CheckboxGroup from './CheckboxGroup';
import RadioGroup from './RadioGroup';

interface ChronicKnowledgeSectionProps {
  values: FormValues;
  setFieldValue: (field: keyof FormValues, value: FormValues[keyof FormValues]) => void;
  handleChange: (field: keyof FormValues) => (value: string) => void;
  disabled?: boolean;
}

export default function ChronicKnowledgeSection({
  values,
  setFieldValue,
  handleChange,
  disabled = false,
}: ChronicKnowledgeSectionProps) {
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.question}>
        What are some things you usually do to keep yourself healthy?
      </Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        placeholder="Your answer"
        value={values.healthyLivingPractices ?? ''}
        onChangeText={handleChange('healthyLivingPractices')}
        multiline
        editable={!disabled}
      />

      <Text style={styles.subheading}>Hypertension</Text>
      <Text style={styles.question}>What is hypertension?</Text>
      <CheckboxGroup
        name="hypertensionDefinition"
        options={[
          'High blood sugar',
          'High blood pressure',
          'High blood fat',
          'Stomach pain',
          'Headache',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherHypertensionDefinition"
        otherValue={values.otherHypertensionDefinition ?? undefined}
        onOtherChange={handleChange('otherHypertensionDefinition')}
        disabled={disabled}
      />

      <Text style={styles.question}>
        What should you do to prevent yourself from developing hypertension? (Select all that apply)
      </Text>
      <CheckboxGroup
        name="hypertensionActions"
        options={[
          'Exercise more',
          'Eat less salty food',
          'Eat more fried food',
          'Drink more coffee',
          'Eat more fruits/vegetables',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherHypertensionActions"
        otherValue={values.otherHypertensionActions ?? undefined}
        onOtherChange={handleChange('otherHypertensionActions')}
        disabled={disabled}
      />

      <Text style={styles.subheading}>Cholesterol</Text>
      <Text style={styles.question}>What is high cholesterol?</Text>
      <CheckboxGroup
        name="highCholesterolDefinition"
        options={[
          'High blood sugar',
          'High blood pressure',
          'High blood fat',
          'Stomach pain',
          'Headache',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherHighCholesterolDefinition"
        otherValue={values.otherHighCholesterolDefinition ?? undefined}
        onOtherChange={handleChange('otherHighCholesterolDefinition')}
        disabled={disabled}
      />

      <Text style={styles.question}>
        What should you do to prevent yourself from developing high cholesterol? (Select all that
        apply)
      </Text>
      <CheckboxGroup
        name="highCholesterolActions"
        options={[
          'Rest more by increasing sedentary activity',
          'Decreasing intake of fatty foods and sugary drinks',
          'Try to lose weight to stay within the healthy range',
          'Quit smoking',
          'Stop consuming fruits and vegetables',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherHighCholesterolActions"
        otherValue={values.otherHighCholesterolActions ?? undefined}
        onOtherChange={handleChange('otherHighCholesterolActions')}
        disabled={disabled}
      />

      <Text style={styles.subheading}>Diabetes</Text>
      <Text style={styles.question}>What is diabetes?</Text>
      <CheckboxGroup
        name="diabetesDefinition"
        options={[
          'High blood sugar',
          'High blood pressure',
          'High blood fat',
          'Stomach pain',
          'Headache',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherDiabetesDefinition"
        otherValue={values.otherDiabetesDefinition ?? undefined}
        onOtherChange={handleChange('otherDiabetesDefinition')}
        disabled={disabled}
      />

      <Text style={styles.question}>
        What should you do to prevent diabetes? (Select all that apply)
      </Text>
      <CheckboxGroup
        name="diabetesActions"
        options={[
          'Drink sweet drinks',
          'Exercise regularly',
          'Eat more fried food',
          'Avoid skipping meals',
          'Drink alcohol',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherDiabetesActions"
        otherValue={values.otherDiabetesActions ?? undefined}
        onOtherChange={handleChange('otherDiabetesActions')}
        disabled={disabled}
      />

      <Text style={styles.subheading}>Healthy Eating</Text>
      <Text style={styles.question}>
        How often do you eat healthy food — food that is not too salty or too oily, and includes
        fruits and vegetables?
      </Text>
      <RadioGroup
        name="healthyFoodFrequency"
        options={[
          { label: 'Yes, most of the time (5-7 days a week)', value: 'most_of_the_time' },
          { label: 'Sometimes (2-4 days a week)', value: 'sometimes' },
          { label: 'No, not really', value: 'no_not_really' },
        ]}
        values={values}
        setFieldValue={setFieldValue}
        disabled={disabled}
      />

      <Text style={styles.question}>If you do not eat healthy food most of the time, why not?</Text>
      <CheckboxGroup
        name="unhealthyFoodReasons"
        options={[
          'Healthy food is too expensive',
          "It's hard to find in the village",
          "I don't have time to cook/get healthy food",
          'I prefer salty or oily food',
          "I don't know what foods are healthy",
          'I eat healthily most of the time',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherUnhealthyFoodReasons"
        otherValue={values.otherUnhealthyFoodReasons ?? undefined}
        onOtherChange={handleChange('otherUnhealthyFoodReasons')}
        disabled={disabled}
      />

      <Text style={styles.question}>
        What would need to change for you to eat healthier food more often?
      </Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        placeholder="Your answer"
        value={values.healthierEatingChangesNeeded ?? ''}
        onChangeText={handleChange('healthierEatingChangesNeeded')}
        multiline
        editable={!disabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  subheading: {
    fontWeight: '600',
    fontSize: 17,
    marginTop: 14,
    marginBottom: 6,
    color: '#444',
  },
  question: {
    fontSize: 16,
    fontWeight: '500',
    marginVertical: 6,
    color: '#333',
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
