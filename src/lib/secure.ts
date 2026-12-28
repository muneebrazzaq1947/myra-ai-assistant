import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'myra_gemini_api_key';

/** The user's own Gemini API key, kept in the phone's secure storage. */
export async function getApiKey(): Promise<string> {
  if (Platform.OS === 'web') {
    try {
      return globalThis.localStorage?.getItem(KEY) ?? '';
    } catch {
      return '';
    }
  }
  try {
    return (await SecureStore.getItemAsync(KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function setApiKey(value: string): Promise<void> {
  const trimmed = value.trim();
  if (Platform.OS === 'web') {
    try {
      if (trimmed) globalThis.localStorage?.setItem(KEY, trimmed);
      else globalThis.localStorage?.removeItem(KEY);
    } catch {
      // ignore storage errors on web
    }
    return;
  }
  if (trimmed) await SecureStore.setItemAsync(KEY, trimmed);
  else await SecureStore.deleteItemAsync(KEY);
}
