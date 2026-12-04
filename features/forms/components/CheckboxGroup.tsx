import { Checkbox } from 'expo-checkbox';
import { View, Text, TextInput, StyleSheet } from 'react-native';

import { FormValues } from '../types';

// The value is what gets stored; a separate label lets wording change without
// splitting answers from earlier surveys. An exclusive option (e.g. "No, don't
// have") cannot be selected together with any other option.
export type CheckboxOption = string | { label: string; value: string; exclusive?: boolean };

interface CheckboxGroupProps {
  name: keyof FormValues;
  options: CheckboxOption[];
  values: FormValues;
  setFieldValue: (field: keyof FormValues, value: FormValues[keyof FormValues]) => void;
  errors?: string;
  touched?: boolean;
  otherFieldName?: string;
  otherValue?: string;
  onOtherChange?: (text: string) => void;
  disabled?: boolean;
}

export default function CheckboxGroup({
  name,
  options,
  values,
  setFieldValue,
  errors,
  touched,
  otherFieldName,
  otherValue,
  onOtherChange,
  disabled = false,
}: CheckboxGroupProps) {
  const exclusiveValues = options.flatMap((opt) =>
    typeof opt !== 'string' && opt.exclusive ? [opt.value] : []
  );

  const handleCheckbox = (opt: string) => {
    if (disabled) return;
    const currentArray = (Array.isArray(values[name]) ? values[name] : []) as string[];
    if (currentArray.includes(opt)) {
      setFieldValue(
        name,
        currentArray.filter((v) => v !== opt)
      );
    } else if (exclusiveValues.includes(opt)) {
      setFieldValue(name, [opt]);
    } else {
      setFieldValue(name, [...currentArray.filter((v) => !exclusiveValues.includes(v)), opt]);
    }
  };

  return (
    <View>
      {options.map((opt) => {
        const { label, value } = typeof opt === 'string' ? { label: opt, value: opt } : opt;
        return (
          <View key={value} style={styles.checkboxContainer}>
            <Checkbox
              value={(Array.isArray(values[name]) ? values[name] : []).includes(value)}
              onValueChange={() => handleCheckbox(value)}
              style={styles.checkbox}
              disabled={disabled}
            />
            <Text style={styles.label}>{label}</Text>
          </View>
        );
      })}
      {otherFieldName && Array.isArray(values[name]) && values[name].includes('Others') && (
        <TextInput
          style={styles.input}
          placeholder="Please specify"
          value={otherValue}
          onChangeText={onOtherChange}
          editable={!disabled}
        />
      )}
      {errors && touched && <Text style={styles.error}>{errors}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  checkbox: {
    marginRight: 10,
    width: 18,
    height: 18,
  },
  label: {
    flex: 1,
    fontSize: 16,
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
  error: {
    color: 'red',
    marginBottom: 8,
  },
});
