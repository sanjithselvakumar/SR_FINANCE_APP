import { Redirect } from 'expo-router';

export default function Index() {
  // The root layout will handle the redirect based on auth status,
  // but if we hit this, just redirect to tabs as a fallback.
  return <Redirect href="/(tabs)" />;
}
