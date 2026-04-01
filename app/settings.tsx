import { useState } from 'react';
import { Button, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { useActivitiesStore } from '../hooks/useActivitiesStore';

export default function SettingsScreen() {
  const offset = useActivitiesStore((s) => s.dayBoundaryOffsetMinutes);
  const setOffset = useActivitiesStore((s) => s.setDayBoundaryOffsetMinutes);

  const enabled = useActivitiesStore((s) => s.sheetsSyncEnabled);
  const setEnabled = useActivitiesStore((s) => s.setSheetsSyncEnabled);
  const endpoint = useActivitiesStore((s) => s.sheetsEndpointUrl);
  const setEndpoint = useActivitiesStore((s) => s.setSheetsEndpointUrl);
  const secret = useActivitiesStore((s) => s.sheetsSecret);
  const setSecret = useActivitiesStore((s) => s.setSheetsSecret);
  const sync = useActivitiesStore((s) => s.syncPendingUploads);
  const importFromSheets = useActivitiesStore((s) => s.importFromSheets);
  const pending = useActivitiesStore((s) => s.pendingUploads.length);
  const last = useActivitiesStore((s) => s.lastSuccessfulSyncAt);

  const [urlDraft, setUrlDraft] = useState(endpoint);
  const [secretDraft, setSecretDraft] = useState(secret);

  const hours = Math.trunc(offset / 60);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Day boundary (UTC offset)</Text>
      <Text style={styles.value}>UTC{hours >= 0 ? '+' : ''}{hours}</Text>
      <View style={styles.row}>
        <Button title="-" onPress={() => setOffset((hours - 1) * 60)} />
        <Button title="+" onPress={() => setOffset((hours + 1) * 60)} />
      </View>
      <Button title="Set to Tomsk (UTC+7)" onPress={() => setOffset(420)} />

      <Text style={styles.title}>Google Sheets Backup</Text>
      <View style={styles.row}><Text>Enable</Text><Switch value={enabled} onValueChange={setEnabled} /></View>
      <TextInput style={styles.input} value={urlDraft} onChangeText={setUrlDraft} onEndEditing={() => setEndpoint(urlDraft)} placeholder="Endpoint URL" />
      <TextInput style={styles.input} value={secretDraft} onChangeText={setSecretDraft} onEndEditing={() => setSecret(secretDraft)} placeholder="Secret" />
      <Button title="Sync now" onPress={sync} />
      <Button title="Import from Sheets" onPress={importFromSheets} />
      <Text>Pending uploads: {pending}</Text>
      <Text>Last sync: {last ?? 'Never'}</Text>
      <Text style={styles.note}>Create the endpoint in Google Apps Script and paste the Web App URL + secret here.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 10 },
  title: { fontSize: 18, fontWeight: '700', marginTop: 8 },
  value: { fontSize: 16 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 10 },
  note: { color: '#555' },
});
