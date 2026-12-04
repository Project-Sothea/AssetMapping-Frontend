import { View, Text, StyleSheet, TextInput } from 'react-native';

import { FormValues } from '../types';

const QUESTIONS: { field: keyof FormValues; question: string }[] = [
  {
    field: 'previousVisitLearningRecall',
    question: 'What do you remember learning from our previous Project Sothea visits?',
  },
  {
    field: 'previousVisitLearningApplication',
    question:
      'Have you applied anything you learned from our previous Project Sothea visits in your daily life? If yes, could you share an example?',
  },
  {
    field: 'previousVisitLearningBarriers',
    question:
      'What has made it difficult for you to practise what you learned from our previous visits, if anything?',
  },
  {
    field: 'otherLearningAreas',
    question: 'What other areas are you interested in learning about?',
  },
  {
    field: 'currentHealthConcern',
    question: 'What is your most pressing health need or concern right now?',
  },
  {
    field: 'futureHealthSupportRequested',
    question: 'How would you like Project Sothea to best support your health in the future?',
  },
];

interface FutureNeedsSectionProps {
  values: FormValues;
  handleChange: (field: keyof FormValues) => (value: string) => void;
  disabled?: boolean;
}

export default function FutureNeedsSection({
  values,
  handleChange,
  disabled = false,
}: FutureNeedsSectionProps) {
  return (
    <View style={{ gap: 12 }}>
      {QUESTIONS.map(({ field, question }) => (
        <View key={field}>
          <Text style={styles.question}>{question}</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            placeholder="Your answer"
            value={(values[field] as string | null | undefined) ?? ''}
            onChangeText={handleChange(field)}
            multiline
            editable={!disabled}
          />
        </View>
      ))}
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
