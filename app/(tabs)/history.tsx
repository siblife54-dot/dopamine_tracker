import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { HistoryCard } from '../../components/HistoryCard';
import { useActivitiesStore } from '../../hooks/useActivitiesStore';

export default function HistoryScreen() {
  const router = useRouter();
  const today = useActivitiesStore((s) => s.getLiveDaySnapshot());
  const history = useActivitiesStore((s) => s.history);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.heading}>Today (Live)</Text>
      <HistoryCard day={today} title="Today (Live)" onPress={() => router.push(`/day?dateKey=${today.dateKey}`)} />

      <View style={{ height: 10 }} />
      <Text style={styles.heading}>Past Days</Text>
      {history.map((item) => (
        <HistoryCard
          key={item.dateKey}
          day={{ ...item, isLive: false, availableSeconds: (item.earnedMinutes + item.fixTimeMinutes) * 60 - item.spentSeconds }}
          onPress={() => router.push(`/day?dateKey=${item.dateKey}`)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  heading: { fontSize: 18, fontWeight: '700', marginBottom: 10 },
});
