# Myra AI Assistant

A personal AI assistant app for Android and iOS, built with Expo (React Native) and TypeScript.
Talk to Myra in text, hear her replies read aloud, switch between five personas, and save
memories she keeps in mind in every conversation.

## Features

- **Chat** with an AI assistant powered by Google Gemini (bring your own free API key)
- **Voice replies** — every answer can be read aloud (Urdu, English and other languages)
- **Five personas** — Assistant, Girlfriend, Partner, Zen, Hype — switch with one tap
- **Memories** — save facts about yourself; Myra uses them in every chat
- **Settings** — your name, the assistant's name, API key, voice on/off, default persona
- Your API key is stored in the device's secure storage (expo-secure-store), never in the code

## Requirements

- Node.js 20 or newer
- A free Gemini API key: https://aistudio.google.com/app/apikey
- A free Expo account (for cloud builds): https://expo.dev/signup

## Run locally

```bash
npm install
npx expo start
```

Scan the QR code with the Expo Go app on your phone, or press `a` for an Android emulator.

## Build an installable Android APK (free, in Expo's cloud)

```bash
npm install
npm install -g eas-cli
eas login
eas init
eas build --platform android --profile preview
```

When the build finishes, open the link on your Android phone, download the `.apk` and install it.
See [BUILD_GUIDE.md](BUILD_GUIDE.md) for the full guide, including iPhone and Google Play.

## Project structure

```
src/
  app/                 Expo Router screens
    (tabs)/index.tsx     Chat screen
    (tabs)/memories.tsx  Saved memories
    (tabs)/settings.tsx  Settings
  components/          Shared UI components
  constants/theme.ts   Colors and spacing
  hooks/               Persistent state hook
  lib/
    ai.ts              Gemini API client
    personas.ts        Persona definitions and prompts
    secure.ts          Secure storage for the API key
    storage.ts         Async storage helpers
    config.ts          Runtime configuration
assets/images/icon.png App icon
app.json               Expo app configuration (name, package id, plugins)
eas.json               EAS build profiles
```

## Notes

- The app calls the Gemini API directly from the device using the key you enter in Settings.
  Nothing is sent anywhere else.
- Not included in this version: phone call / SMS / camera control, always-on background
  listening, and becoming the system default assistant — those need special Android system
  permissions and background services.
