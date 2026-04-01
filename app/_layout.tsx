import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="add" options={{ presentation: 'modal' }} />
      <Stack.Screen name="edit" options={{ presentation: 'modal' }} />
      <Stack.Screen name="timer" options={{ presentation: 'modal' }} />
      <Stack.Screen name="settings" options={{ presentation: 'modal', title: 'Settings' }} />
      <Stack.Screen name="adjust-spent" options={{ presentation: 'modal', title: 'Adjust Spent Time' }} />
      <Stack.Screen name="day" options={{ title: 'Day Details' }} />
      <Stack.Screen name="edit-day" options={{ presentation: 'modal', title: 'Edit Day' }} />
    </Stack>
  );
}
