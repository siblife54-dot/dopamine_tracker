import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';

import { useActivitiesStore } from '../hooks/useActivitiesStore';

export default function AdjustSpentScreen() {
  const router = useRouter();
  const [hours, setHours] = useState('0');
  const [minutes, setMinutes] = useState('0');

  const timerStatus = useActivitiesStore((s) => s.timerStatus);
  const pauseTimer = useActivitiesStore((s) => s.pauseTimer);
  const adjustSpentSeconds = useActivitiesStore((s) => s.adjustSpentSeconds);
  const live = useActivitiesStore((s) => s.getLiveDaySnapshot());

  const deltaSeconds = (Number(hours || 0) * 60 + Number(minutes || 0)) * 60;

  const apply = (sign: 1 | -1) => {
    if (timerStatus === 'running') pauseTimer();
    adjustSpentSeconds(deltaSeconds * sign);
    router.back();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Adjust Spent Time</Text>
      <Text>Spent: {Math.trunc(live.spentSeconds / 60)}m</Text>
      <Text>Available: {Math.trunc(live.availableSeconds / 60)}m</Text>
      <TextInput value={hours} onChangeText={setHours} keyboardType="number-pad" placeholder="Hours" style={styles.input} />
      <TextInput value={minutes} onChangeText={setMinutes} keyboardType="number-pad" placeholder="Minutes" style={styles.input} />
      <Button title="Add Spent" onPress={() => apply(1)} />
      <Button title="Reduce Spent" onPress={() => apply(-1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 10 },
  title: { fontSize: 22, fontWeight: '700' },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 10 },
});
