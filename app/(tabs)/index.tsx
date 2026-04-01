import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useActivitiesStore } from '../../hooks/useActivitiesStore';

export default function TodayScreen() {
  const live = useActivitiesStore((s) => s.getLiveDaySnapshot());
  const availableMinutes = Math.trunc(live.availableSeconds / 60);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dopamine Tracker</Text>
      <Text>Today: {live.dateKey}</Text>
      <Text>Earned: {live.earnedMinutes}m</Text>
      <Text>Fix Time: {live.fixTimeMinutes}m</Text>
      <Text>Spent: {Math.trunc(live.spentSeconds / 60)}m</Text>
      <Text style={availableMinutes < 0 ? styles.negative : undefined}>Available: {availableMinutes}m</Text>

      <Link href="/adjust-spent" style={styles.link}>Edit Spent</Link>
      <Link href="/settings" style={styles.link}>Settings</Link>
      <Link href={`/day?dateKey=${live.dateKey}`} style={styles.link}>Open Day Details</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 10, backgroundColor: '#f5f5f5' },
  title: { fontSize: 24, fontWeight: '700' },
  link: { color: '#0a66c2', fontWeight: '700', marginTop: 8 },
  negative: { color: '#b00020', fontWeight: '700' },
});
