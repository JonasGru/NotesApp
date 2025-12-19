import React, { useEffect } from 'react';
import NotesScreen from './src/screens/NotesScreen';

// Page options for Expo Router — sets the header title in-app
export const options = {
  title: 'Notes App LLM',
};

// Also set the HTML title when running on web
export default function Page() {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Notes App LLM';
    }
  }, []);

  return <NotesScreen />;
}
