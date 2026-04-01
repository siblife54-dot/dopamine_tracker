import { Link, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useActivitiesStore } from '../hooks/useActivitiesStore';

export default function DayScreen() {
  const params = useLocalSearchParams<{ dateKey: string }>();
  const dateKey = params.dateKey;
  const day = useActivitiesStore((s) => (dateKey ? s.getDayRecord(dateKey) : null));

  if (!dateKey || !day) return <View style={styles.container}><Text>Day not found.</Text></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{day.dateKey} {day.isLive ? '(Live)' : ''}</Text>
      <Text>Earned: {day.earnedMinutes}m</Text>
      <Text>Fix: {day.fixTimeMinutes}m</Text>
      <Text>Spent: {Math.trunc(day.spentSeconds / 60)}m</Text>
      <Text>Available: {Math.trunc(day.availableSeconds / 60)}m</Text>
      <Text style={styles.subtitle}>Activities</Text>
      {Object.entries(day.byActivity).map(([name, minutes]) => (
        <Text key={name}>{name}: {minutes}m</Text>
      ))}
      <Link href={`/edit-day?dateKey=${day.dateKey}`} style={styles.link}>Edit</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 8 },
  title: { fontSize: 22, fontWeight: '700' },
  subtitle: { marginTop: 8, fontWeight: '700' },
  link: { color: '#0a66c2', fontWeight: '700', marginTop: 10 },
});
