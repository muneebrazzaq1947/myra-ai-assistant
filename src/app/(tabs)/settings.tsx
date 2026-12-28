import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Switch, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, TextField } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { PERSONAS, type PersonaId } from '@/lib/personas';
import { getApiKey, setApiKey } from '@/lib/secure';

type Profile = { userName: string; assistantName: string; persona: PersonaId; speak: boolean };

const DEFAULT_PROFILE: Profile = {
  userName: '',
  assistantName: 'Myra',
  persona: 'assistant',
  speak: true,
};

export default function SettingsScreen() {
  const colors = useColors();
  const [profile, setProfile, status] = usePersistentState<Profile>('profile', DEFAULT_PROFILE);
  const [keyInput, setKeyInput] = useState('');
  const [keySaved, setKeySaved] = useState(false);
  const [keyLoading, setKeyLoading] = useState(true);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    getApiKey()
      .then((k) => {
        setKeyInput(k);
        setKeySaved(k.length > 0);
      })
      .finally(() => setKeyLoading(false));
  }, []);

  const saveKey = async () => {
    await setApiKey(keyInput);
    setKeySaved(keyInput.trim().length > 0);
  };

  const saveNames = () => {
    if (!profile.assistantName.trim()) {
      setNameError('Give your assistant a name.');
      return;
    }
    setNameError(null);
    setProfile((prev) => ({
      ...prev,
      userName: prev.userName.trim(),
      assistantName: prev.assistantName.trim(),
    }));
  };

  if (status === 'loading' || keyLoading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Your identity</Text>
        <TextField
          label="Your name"
          placeholder="What should Myra call you?"
          value={profile.userName}
          onChangeText={(t) => setProfile((prev) => ({ ...prev, userName: t }))}
          maxLength={40}
        />
        <TextField
          label="Assistant name"
          placeholder="Myra"
          value={profile.assistantName}
          onChangeText={(t) => {
            setProfile((prev) => ({ ...prev, assistantName: t }));
            if (nameError) setNameError(null);
          }}
          error={nameError}
          maxLength={30}
        />
        <Button title="Save names" variant="secondary" onPress={saveNames} />
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Gemini API key</Text>
        <Text style={[styles.help, { color: colors.muted }]}>
          Myra uses your own free Google AI Studio key. It is stored securely on this phone only.
        </Text>
        <Button
          title="Get a free key"
          variant="secondary"
          icon="open-outline"
          onPress={() => Linking.openURL('https://aistudio.google.com/app/apikey')}
        />
        <TextField
          label="API key"
          placeholder="AIza…"
          value={keyInput}
          onChangeText={setKeyInput}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />
        <Button
          title={keySaved ? 'Update key' : 'Save key'}
          icon="key-outline"
          onPress={saveKey}
        />
        {keySaved ? (
          <Text style={[styles.help, { color: colors.primary }]}>✓ Key saved on this device</Text>
        ) : null}
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Voice</Text>
        <View style={styles.switchRow}>
          <Text style={[styles.switchLabel, { color: colors.text }]}>Speak replies aloud</Text>
          <Switch
            value={profile.speak}
            onValueChange={(v) => setProfile((prev) => ({ ...prev, speak: v }))}
            trackColor={{ true: colors.primary }}
          />
        </View>
      </Card>

      <Card>
        <Text style={[styles.section, { color: colors.text }]}>Default mood</Text>
        <View style={styles.personaWrap}>
          {PERSONAS.map((p) => {
            const active = p.id === profile.persona;
            return (
              <Button
                key={p.id}
                title={`${p.emoji} ${p.name}`}
                variant={active ? 'primary' : 'secondary'}
                onPress={() => setProfile((prev) => ({ ...prev, persona: p.id }))}
              />
            );
          })}
        </View>
      </Card>

      <Text style={[styles.version, { color: colors.muted }]}>
        Myra AI Assistant · Version {Constants.expoConfig?.version ?? '1.0.0'}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 17, fontWeight: '700' },
  help: { fontSize: 13, lineHeight: 19 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { fontSize: 15 },
  personaWrap: { gap: spacing.sm },
  version: { fontSize: 13, textAlign: 'center', marginTop: spacing.sm },
});
