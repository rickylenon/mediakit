import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { HomeScreen } from './src/screens/HomeScreen';
import { ImageCompressorScreen } from './src/screens/ImageCompressorScreen';

type Screen = 'home' | 'compressor';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');

  console.log('[App] render', { screen });

  return (
    <>
      <StatusBar style="light" />
      {screen === 'home' ? (
        <HomeScreen onOpenCompressor={() => setScreen('compressor')} />
      ) : (
        <ImageCompressorScreen onBack={() => setScreen('home')} />
      )}
    </>
  );
}
