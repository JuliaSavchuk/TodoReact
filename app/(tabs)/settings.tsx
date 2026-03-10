import { View, Text, Switch, StyleSheet } from 'react-native';
import useTheme from '@/hooks/useTheme';

export default function SettingsScreen() {
  const { colors, isDark, toggleTheme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <Text style={[styles.title, { color: colors.text }]}>Налаштування</Text>
      
      <View style={styles.themeRow}>
        <Text style={[styles.label, { color: colors.text }]}>Темна тема</Text>
        <Switch value={isDark} onValueChange={toggleTheme} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 30 },
  themeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 20 },
});