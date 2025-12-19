import { Stack } from "expo-router";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider as PaperProvider } from 'react-native-paper';

export default function RootLayout() {
  // Wrap the app in GestureHandlerRootView and PaperProvider so gestures
  // (Swipeable, PanGestureHandler) and Paper components work correctly.
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PaperProvider>
        <Stack>
          {/* Make sure the root index page has a friendly title */}
          <Stack.Screen name="index" options={{ title: 'Notes App LLM' }} />
          {/* Explicitly set a friendly title for the Category Manager route so the
              header doesn't show the file path. The route name follows the
              file-based router path for the page under `app/src/screens`. */}
          <Stack.Screen name="src/screens/CategoryManagerScreen" options={{ title: 'Manage Categories' }} />
        </Stack>
      </PaperProvider>
    </GestureHandlerRootView>
  );
}
