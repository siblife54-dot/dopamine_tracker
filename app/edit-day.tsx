import { useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { DayRecord } from '../types';
import { useActivitiesStore } from '../hooks/useActivitiesStore';

export default function EditDayScreen() {
  const router = useRouter();
  const { dateKey } = useLocalSearchParams<{ dateKey: string }>();

  const todayKey = useActivitiesStore((s) => s.getTodayKey());
  const day = useActivitiesStore((s) => (dateKey ? s.getDayRecord(dateKey) : null));
  const activities = useActivitiesStore((s) => s.activities);
  const updateTodayFromEditor = useActivitiesStore((s) => s.updateTodayFromEditor);
  const updateHistoryDay = useActivitiesStore((s) => s.updateHistoryDay);

  const [byActivity, setByActivity] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    Object.entries(day?.byActivity ?? {}).forEach(([k, v]) => (initial[k] = String(v)));
    return initial;
  });
  const [newName, setNewName] = useState('');
  const [earnedManual, setEarnedManual] = useState(String(day?.earnedManualMinutes ?? 0));
  const [fixMinutes, setFixMinutes] = useState(String(day?.fixTimeMinutes ?? 0));
  const [spentMinutes, setSpentMinutes] = useState(String(Math.trunc((day?.spentSeconds ?? 0) / 60)));
  const [spentSecondsOnly, setSpentSecondsOnly] = useState(String((day?.spentSeconds ?? 0) % 60));

  const preview = useMemo(() => {
    const parsed = Object.fromEntries(Object.entries(byActivity).map(([k, v]) => [k, Math.max(0, Math.trunc(Number(v || 0)))]));
    const earned = Object.values(parsed).reduce((a, b) => a + b, 0) + Number(earnedManual || 0);
    const spent = Number(spentMinutes || 0) * 60 + Number(spentSecondsOnly || 0);
    const available = (earned + Number(fixMinutes || 0)) * 60 - spent;
    return { earned, spent, available, parsed };
  }, [byActivity, earnedManual, fixMinutes, spentMinutes, spentSecondsOnly]);

  if (!day || !dateKey) return <View style={styles.container}><Text>Missing day.</Text></View>;

  const onAddActivity = () => {
    if (!newName.trim()) return;
    setByActivity((s) => ({ ...s, [newName.trim()]: String(dateKey === todayKey ? 0 : 30) }));
    setNewName('');
  };

  const onSave = () => {
    if (dateKey === todayKey) {
      const todayMap: Record<string, number> = {};
      Object.entries(preview.parsed).forEach(([k, v]) => {
        todayMap[k] = v;
      });
      activities.forEach((a) => {
        if (todayMap[a.name] === undefined) todayMap[a.name] = 0;
      });
      updateTodayFromEditor({
        byActivity: todayMap,
        earnedManualMinutes: Number(earnedManual || 0),
        fixTimeMinutes: Number(fixMinutes || 0),
        spentSeconds: preview.spent,
      });
    } else {
      const record: DayRecord = {
        dateKey,
        byActivity: preview.parsed,
        earnedManualMinutes: Number(earnedManual || 0),
        earnedMinutes: preview.earned,
        fixTimeMinutes: Number(fixMinutes || 0),
        spentSeconds: preview.spent,
      };
      updateHistoryDay(dateKey, record);
    }
    router.back();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 10 }}>
      <Text style={styles.title}>Edit {dateKey}</Text>
      {Object.entries(byActivity).map(([name, value]) => (
        <View key={name} style={styles.row}>
          <Text style={{ width: 120 }}>{name}</Text>
          <TextInput style={styles.input} value={value} onChangeText={(v) => setByActivity((s) => ({ ...s, [name]: v }))} keyboardType="number-pad" />
        </View>
      ))}
      <View style={styles.row}>
        <TextInput style={[styles.input, { flex: 1 }]} value={newName} onChangeText={setNewName} placeholder="New activity" />
        <Button title="Add" onPress={onAddActivity} />
      </View>

      <TextInput style={styles.input} value={earnedManual} onChangeText={setEarnedManual} keyboardType="numbers-and-punctuation" placeholder="Earned adjustment (minutes)" />
      <TextInput style={styles.input} value={fixMinutes} onChangeText={setFixMinutes} keyboardType="numbers-and-punctuation" placeholder="Fix time minutes" />
      <TextInput style={styles.input} value={spentMinutes} onChangeText={setSpentMinutes} keyboardType="number-pad" placeholder="Spent minutes" />
      <TextInput style={styles.input} value={spentSecondsOnly} onChangeText={setSpentSecondsOnly} keyboardType="number-pad" placeholder="Spent extra seconds" />

      <Text>Preview Earned: {preview.earned}m</Text>
      <Text>Preview Spent: {preview.spent}s</Text>
      <Text>Preview Available: {Math.trunc(preview.available / 60)}m</Text>

      <Button title="Save" onPress={onSave} />
      <Button title="Cancel" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 20, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 10, minWidth: 80 },
});
