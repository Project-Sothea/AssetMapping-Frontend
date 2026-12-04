import { View, Text, StyleSheet } from 'react-native';

import { FormValues } from '../types';

import CheckboxGroup from './CheckboxGroup';

interface AcuteKnowledgeSectionProps {
  values: FormValues;
  setFieldValue: (field: keyof FormValues, value: FormValues[keyof FormValues]) => void;
  handleChange: (field: keyof FormValues) => (value: string) => void;
  disabled?: boolean;
}

export default function AcuteKnowledgeSection({
  values,
  setFieldValue,
  handleChange,
  disabled = false,
}: AcuteKnowledgeSectionProps) {
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.subheading}>Diarrhoea</Text>
      <Text style={styles.question}>What is diarrhoea?</Text>
      <CheckboxGroup
        name="diarrhoeaDefinition"
        options={[
          'Back pain',
          'Watery and loose stools',
          'Nose bleed',
          'Hearing loss',
          'Toothache',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherDiarrhoeaDefinition"
        otherValue={values.otherDiarrhoeaDefinition ?? undefined}
        onOtherChange={handleChange('otherDiarrhoeaDefinition')}
        disabled={disabled}
      />

      <Text style={styles.question}>
        What should you do if you have diarrhoea? (Select all that apply)
      </Text>
      <CheckboxGroup
        name="diarrhoeaActions"
        options={[
          'Stop drinking water',
          'Drink more water',
          'Eat cold foods',
          'Exercise more',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherDiarrhoeaActions"
        otherValue={values.otherDiarrhoeaActions ?? undefined}
        onOtherChange={handleChange('otherDiarrhoeaActions')}
        disabled={disabled}
      />

      <Text style={styles.subheading}>Common Cold</Text>
      <Text style={styles.question}>How does a common cold present?</Text>
      <CheckboxGroup
        name="commonColdSymptoms"
        options={[
          'Coughing, runny nose, sore throat, fever',
          'Diarrhoea',
          'Eye swelling',
          'Bloody stools',
          'Ringing in the ears',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherCommonColdSymptoms"
        otherValue={values.otherCommonColdSymptoms ?? undefined}
        onOtherChange={handleChange('otherCommonColdSymptoms')}
        disabled={disabled}
      />

      <Text style={styles.question}>
        If you have a common cold, what should you do? (Select all that apply)
      </Text>
      <CheckboxGroup
        name="commonColdActions"
        options={[
          'Drink more cold water',
          'Cover your mouth when coughing/sneezing',
          'Stand in the rain',
          'Exercise strenuously',
          'Wear a mask to prevent infection spread',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherCommonColdActions"
        otherValue={values.otherCommonColdActions ?? undefined}
        onOtherChange={handleChange('otherCommonColdActions')}
        disabled={disabled}
      />

      <Text style={styles.subheading}>MSK</Text>
      <Text style={styles.question}>What is a musculoskeletal injury?</Text>
      <CheckboxGroup
        name="mskInjuryDefinition"
        options={[
          'Aching and stiffness',
          'Headache',
          'Hand tremors',
          'Constipation',
          'Blurry vision',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherMskInjuryDefinition"
        otherValue={values.otherMskInjuryDefinition ?? undefined}
        onOtherChange={handleChange('otherMskInjuryDefinition')}
        disabled={disabled}
      />

      <Text style={styles.question}>
        How should you manage a musculoskeletal injury? (Select all that apply)
      </Text>
      <CheckboxGroup
        name="mskInjuryActions"
        options={[
          'Prevent exertion',
          'Get medical help',
          'Increase movement',
          'Press aggressively',
          'Gently rotate the joint (if not very painful)',
          'Others',
        ]}
        values={values}
        setFieldValue={setFieldValue}
        otherFieldName="otherMskInjuryActions"
        otherValue={values.otherMskInjuryActions ?? undefined}
        onOtherChange={handleChange('otherMskInjuryActions')}
        disabled={disabled}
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
});
