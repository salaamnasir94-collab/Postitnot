import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  ActivityIndicator,
  Linking,
  Platform,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

/**
 * The URL of your published Bolt web app.
 *
 * 1. Open Bolt and click the Publish button (top-right).
 * 2. Copy your published site URL (e.g. https://your-site.bolt.host).
 * 3. Paste it below, replacing the placeholder.
 *
 * Do NOT include a trailing slash.
 */
const APP_URL = "https://digital-rage-room-ap-24je.bolt.host";

export default function App() {
  const [loaded, setLoaded] = useState(false);

  const handleNavigationStateChange = useCallback((navState: any) => {
    // If the WebView tries to open an external link (e.g. a payment or
    // social share target), let the OS handle it instead of loading it
    // inside the app.
    if (!navState.url.startsWith(APP_URL) && !navState.loading) {
      Linking.openURL(navState.url).catch(() => {});
      return false;
    }
  }, []);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#08090f" />
      <SafeAreaView style={styles.container}>
        <WebView
          source={{ uri: APP_URL }}
          style={styles.webview}
          onNavigationStateChange={handleNavigationStateChange}
          onLoadEnd={() => setLoaded(true)}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          allowsBackForwardNavigationGestures={Platform.OS === "ios"}
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color="#f59e0b" />
            </View>
          )}
          renderError={() => (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color="#f59e0b" />
            </View>
          )}
        />
        {!loaded && (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#f59e0b" />
          </View>
        )}
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08090f",
  },
  webview: {
    flex: 1,
    backgroundColor: "#08090f",
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#08090f",
    alignItems: "center",
    justifyContent: "center",
  },
});
