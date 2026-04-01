import { StyleSheet, Text, View } from 'react-native';

import { getDateKeyByOffset, useActivitiesStore } from '../../hooks/useActivitiesStore';

export default function StatsScreen() {
  const offset = useActivitiesStore((s) => s.dayBoundaryOffsetMinutes);
  const today = useActivitiesStore((s) => s.getLiveDaySnapshot());
  const history = useActivitiesStore((s) => s.history);

  const keys: string[] = [];
  const now = Date.now();
  for (let i = 0; i < 7; i++) {
    keys.push(getDateKeyByOffset(offset, now - i * 24 * 3600 * 1000));
  }

  const days = keys.map((k) => (k === today.dateKey ? today : history.find((h) => h.dateKey === k))).filter(Boolean);
  const spentSum = days.reduce((sum, d: any) => sum + d.spentSeconds, 0);
  const fixSum = days.reduce((sum, d: any) => sum + d.fixTimeMinutes, 0);
  const earnedSum = days.reduce((sum, d: any) => sum + d.earnedMinutes, 0);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Last 7 Days</Text>
      <Text>Earned: {earnedSum}m</Text>
      <Text>Fix Time: {fixSum}m</Text>
      <Text>Spent: {Math.trunc(spentSum / 60)}m</Text>
      {days.map((d: any) => (
        <Text key={d.dateKey}>{d.dateKey}: {d.earnedMinutes}m earned / {Math.trunc(d.spentSeconds / 60)}m spent</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 8, backgroundColor: '#f5f5f5' },
  title: { fontSize: 20, fontWeight: '700' },
});
