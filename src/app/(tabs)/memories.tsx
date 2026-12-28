import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { Screen } from '@/components/screen';
import { Button, Card, EmptyState, TextField } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';

export default function MemoriesScreen() {
  const colors = useColors();
  const [memories, setMemories, status] = usePersistentState<string[]>('memories', []);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const text = draft.trim();
    if (!text) {
      setError('Write something to remember first.');
      return;
    }
    if (text.length > 200) {
      setError('Keep it under 200 characters.');
      return;
    }
    setMemories((prev) => [text, ...prev]);
    setDraft('');
    setError(null);
  };

  const remove = (index: number) => {
    setMemories((prev) => prev.filter((_, i) => i !== index));
  };

  if (status === 'loading') {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  if (status === 'error') {
    return (
      <Screen>
        <EmptyState icon="alert-circle-outline" title="Could not load memories" message="Restart the app and try again." />
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <View style={styles.form}>
        <TextField
          label="Add a memory"
          placeholder="e.g. My sister's birthday is 12 March"
          value={draft}
          onChangeText={(t) => {
            setDraft(t);
            if (error) setError(null);
          }}
          error={error}
          maxLength={200}
        />
        <Button title="Save memory" icon="add" onPress={add} />
      </View>

      <FlatList
        data={memories}
        keyExtractor={(item, i) => `${i}-${item}`}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="sparkles-outline"
            title="No memories yet"
            message="Save facts about yourself and Myra will use them in every chat."
          />
        }
        renderItem={({ item, index }) => (
          <Card style={styles.item}>
            <View style={styles.itemRow}>
              <Text style={[styles.itemText, { color: colors.text }]}>{item}</Text>
              <Pressable onPress={() => remove(index)} hitSlop={8} accessibilityLabel="Delete memory">
                <Ionicons name="close-circle-outline" size={22} color={colors.muted} />
              </Pressable>
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { padding: spacing.md, gap: spacing.sm },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  item: { paddingVertical: spacing.sm },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  itemText: { flex: 1, fontSize: 15, lineHeight: 21 },
});
