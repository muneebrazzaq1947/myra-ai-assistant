import Ionicons from '@expo/vector-icons/Ionicons';
import * as Speech from 'expo-speech';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { askMyra, type ChatMessage } from '@/lib/ai';
import { PERSONAS, type PersonaId } from '@/lib/personas';
import { getApiKey } from '@/lib/secure';

type Profile = { userName: string; assistantName: string; persona: PersonaId; speak: boolean };

const DEFAULT_PROFILE: Profile = {
  userName: '',
  assistantName: 'Myra',
  persona: 'assistant',
  speak: true,
};

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const [profile, setProfile, profileStatus] = usePersistentState<Profile>('profile', DEFAULT_PROFILE);
  const [memories] = usePersistentState<string[]>('memories', []);
  const [messages, setMessages, msgStatus] = usePersistentState<ChatMessage[]>('chat', []);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    getApiKey().then((k) => setHasKey(k.length > 0));
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
    }
  }, [messages.length]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;
    setError(null);
    const apiKey = await getApiKey();
    if (!apiKey) {
      setError('Add your free Gemini API key in Settings first.');
      return;
    }
    const userMsg: ChatMessage = { id: `u${Date.now()}`, role: 'user', text, at: Date.now() };
    const history = messages;
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    try {
      const reply = await askMyra({
        apiKey,
        persona: profile.persona,
        userName: profile.userName,
        assistantName: profile.assistantName,
        memories,
        history,
        message: text,
      });
      setMessages((prev) => [
        ...prev,
        { id: `a${Date.now()}`, role: 'assistant', text: reply, at: Date.now() },
      ]);
      if (profile.speak) {
        Speech.stop();
        Speech.speak(reply, { language: 'ur-PK' });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSending(false);
    }
  }, [input, sending, messages, profile, memories, setMessages]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setError(null);
  }, [setMessages]);

  if (profileStatus === 'loading' || msgStatus === 'loading') {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }

  const persona = PERSONAS.find((p) => p.id === profile.persona) ?? PERSONAS[0];

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.text }]}>
              {persona.emoji} {profile.assistantName || 'Myra'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>
              {profile.userName ? `Hi ${profile.userName} · ` : ''}
              {persona.name} mode
            </Text>
          </View>
          <Pressable onPress={clearChat} hitSlop={8} accessibilityLabel="Clear chat">
            <Ionicons name="trash-outline" size={22} color={colors.muted} />
          </Pressable>
        </View>

        <View style={styles.personaRow}>
          {PERSONAS.map((p) => {
            const active = p.id === profile.persona;
            return (
              <Pressable
                key={p.id}
                onPress={() => setProfile((prev) => ({ ...prev, persona: p.id }))}
                style={[
                  styles.personaChip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}>
                <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 13, fontWeight: '600' }}>
                  {p.emoji} {p.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {hasKey === false ? (
          <View style={[styles.banner, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.bannerText, { color: colors.text }]}>
              Add your free Gemini API key to start chatting.
            </Text>
            <Pressable onPress={() => router.push('/settings')}>
              <Text style={[styles.link, { color: colors.primary }]}>Open Settings →</Text>
            </Pressable>
          </View>
        ) : null}

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Say hello to {profile.assistantName || 'Myra'}
              </Text>
              <Text style={[styles.emptyBody, { color: colors.muted }]}>
                Ask anything, switch moods above, and save things you want remembered in the Memories tab.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const mine = item.role === 'user';
            return (
              <View
                style={[
                  styles.bubble,
                  mine
                    ? { backgroundColor: colors.primary, alignSelf: 'flex-end' }
                    : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth, alignSelf: 'flex-start' },
                ]}>
                <Text style={{ color: mine ? colors.onPrimary : colors.text, fontSize: 15, lineHeight: 21 }}>
                  {item.text}
                </Text>
              </View>
            );
          }}
        />

        {error ? (
          <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
        ) : null}

        <View style={[styles.composer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={`Message ${profile.assistantName || 'Myra'}…`}
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.card, borderColor: colors.border }]}
            multiline
            maxLength={1000}
            onSubmitEditing={send}
          />
          <Pressable
            onPress={send}
            disabled={sending || !input.trim()}
            style={[
              styles.sendBtn,
              { backgroundColor: colors.primary, opacity: sending || !input.trim() ? 0.5 : 1 },
            ]}
            accessibilityLabel="Send">
            {sending ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : (
              <Ionicons name="arrow-up" size={20} color={colors.onPrimary} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerText: { flex: 1 },
  title: { fontSize: 20, fontWeight: '700' },
  subtitle: { fontSize: 13, marginTop: 2 },
  personaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  personaChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  banner: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  bannerText: { fontSize: 14 },
  link: { fontSize: 14, fontWeight: '600' },
  listContent: { padding: spacing.md, gap: spacing.sm, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  emptyBody: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  bubble: { maxWidth: '85%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
  error: { paddingHorizontal: spacing.md, paddingBottom: spacing.xs, fontSize: 13 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
  },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
