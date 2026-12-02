import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Coordinates } from '~/shared/utils/coordinates';

type Props = {
  input: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  error: string | null;
  result: Coordinates | null;
  canPreviewOnMap: boolean;
  busy: boolean;
  onAddPin: () => void;
};

function displayCoordinate(value: number) {
  return String(Number(value.toFixed(6)));
}

export function CoordinateSearchBar({
  input,
  onChange,
  onSearch,
  error,
  result,
  canPreviewOnMap,
  busy,
  onAddPin,
}: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.field}>
        <TextInput
          accessibilityLabel="Search coordinates"
          accessibilityHint="Enter latitude then longitude, or paste degrees, minutes and seconds"
          placeholder="Search coordinates · 12.83, 103.39"
          placeholderTextColor="#526572"
          value={input}
          onChangeText={onChange}
          onSubmitEditing={onSearch}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          maxLength={160}
          style={styles.input}
        />
        {!!input && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear coordinates"
            onPress={() => onChange('')}
            style={styles.iconButton}>
            <MaterialIcons name="close" size={21} color="#304854" />
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Find coordinates"
          onPress={onSearch}
          style={[styles.iconButton, styles.searchButton]}>
          <MaterialIcons name="search" size={24} color="#fff" />
        </Pressable>
      </View>
      {!!error && (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
      {result && (
        <View style={styles.result}>
          <View style={styles.resultLabel} accessibilityLiveRegion="polite">
            <Text style={styles.coordinates}>
              {displayCoordinate(result.lat)}, {displayCoordinate(result.lng)}
            </Text>
            <Text style={styles.detail}>
              {canPreviewOnMap ? 'Latitude, longitude' : 'Outside the map preview range'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add pin here"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onAddPin}
            style={[styles.addButton, busy && styles.disabled]}>
            <Text style={styles.addButtonText}>Add pin here</Text>
          </Pressable>
          {busy && <Text style={styles.detail}>Wait for the data transfer to finish.</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomColor: '#cbd5e1',
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  field: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#8da1ad',
    borderWidth: 1,
    borderRadius: 12,
    paddingRight: 2,
  },
  input: { flex: 1, minHeight: 46, paddingHorizontal: 12, color: '#152f3c', fontSize: 16 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  searchButton: { backgroundColor: '#235d73', borderRadius: 9 },
  error: { color: '#9f1239', paddingHorizontal: 4 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 4,
  },
  resultLabel: { flexGrow: 1, flexShrink: 1 },
  coordinates: { color: '#152f3c', fontWeight: '700', fontSize: 16 },
  detail: { color: '#526572', fontSize: 13 },
  addButton: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#235d73',
  },
  disabled: { backgroundColor: '#526572' },
  addButtonText: { color: '#fff', fontWeight: '700' },
});
