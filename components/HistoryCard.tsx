import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DayView } from '../types';

type Props = {
  day: DayView;
  title?: string;
  onPress: () => void;
};

export function HistoryCard({ day, title, onPress }: Props) {
  const availableMinutes = Math.trunc(day.availableSeconds / 60);
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.row}>
        <Text style={styles.title}>{title ?? day.dateKey}</Text>
        <Text style={styles.subtitle}>{day.isLive ? 'Live' : 'Snapshot'}</Text>
      </View>
      <Text>Earned: {day.earnedMinutes}m</Text>
      <Text>Fix: {day.fixTimeMinutes}m</Text>
      <Text>Spent: {Math.trunc(day.spentSeconds / 60)}m</Text>
      <Text style={availableMinutes < 0 ? styles.negative : undefined}>Available: {availableMinutes}m</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, gap: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  subtitle: { color: '#666' },
  negative: { color: '#b00020', fontWeight: '700' },
});
