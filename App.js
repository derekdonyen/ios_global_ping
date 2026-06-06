import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

const API_BASE_URL = "https://api.globalping.io/v1";

const COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "JP", name: "Japan" },
  { code: "TW", name: "Taiwan" },
  { code: "SG", name: "Singapore" },
  { code: "KR", name: "South Korea" },
  { code: "HK", name: "Hong Kong" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "GB", name: "United Kingdom" },
  { code: "FR", name: "France" },
  { code: "NL", name: "Netherlands" },
  { code: "BR", name: "Brazil" },
  { code: "IN", name: "India" }
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function App() {
  const [target, setTarget] = useState("8.8.8.8");
  const [selectedCountry, setSelectedCountry] = useState("US");
  const [limit, setLimit] = useState("3");
  const [isLoading, setIsLoading] = useState(false);
  const [measurement, setMeasurement] = useState(null);
  const [error, setError] = useState("");

  const selectedCountryName = useMemo(() => {
    return COUNTRIES.find((country) => country.code === selectedCountry)?.name;
  }, [selectedCountry]);

  const createMeasurement = async () => {
    const cleanTarget = target.trim();
    const parsedLimit = Number.parseInt(limit, 10);

    if (!cleanTarget) {
      Alert.alert("Target required", "Please enter an IP address or domain.");
      return;
    }

    if (!Number.isFinite(parsedLimit) || parsedLimit < 1 || parsedLimit > 10) {
      Alert.alert("Invalid probe count", "Choose between 1 and 10 probes.");
      return;
    }

    setIsLoading(true);
    setError("");
    setMeasurement(null);

    try {
      const created = await postMeasurement(cleanTarget, selectedCountry, parsedLimit);
      const result = await pollMeasurement(created.id);
      setMeasurement(result);
    } catch (requestError) {
      setError(requestError.message || "Unable to run the measurement.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: "padding", android: undefined })}
        style={styles.keyboard}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.title}>Global Ping</Text>
            <Text style={styles.subtitle}>
              Run ICMP checks from Globalping probes in a selected country.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>IP or domain</Text>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              onChangeText={setTarget}
              placeholder="8.8.8.8 or example.com"
              returnKeyType="done"
              style={styles.input}
              value={target}
            />

            <View style={styles.rowHeader}>
              <Text style={styles.label}>Country</Text>
              <Text style={styles.selected}>{selectedCountryName}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.countryList}
            >
              {COUNTRIES.map((country) => {
                const active = country.code === selectedCountry;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    key={country.code}
                    onPress={() => setSelectedCountry(country.code)}
                    style={[styles.countryChip, active && styles.countryChipActive]}
                  >
                    <Text style={[styles.countryCode, active && styles.countryCodeActive]}>
                      {country.code}
                    </Text>
                    <Text style={[styles.countryName, active && styles.countryNameActive]}>
                      {country.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Probe count</Text>
            <TextInput
              keyboardType="number-pad"
              maxLength={2}
              onChangeText={setLimit}
              style={styles.input}
              value={limit}
            />

            <Pressable
              accessibilityRole="button"
              disabled={isLoading}
              onPress={createMeasurement}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && !isLoading && styles.primaryButtonPressed,
                isLoading && styles.primaryButtonDisabled
              ]}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.primaryButtonText}>Run ping</Text>
              )}
            </Pressable>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {measurement ? <MeasurementResult measurement={measurement} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

async function postMeasurement(target, country, limit) {
  const response = await fetch(`${API_BASE_URL}/measurements`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      target,
      type: "ping",
      locations: [{ country, limit }],
      measurementOptions: {
        packets: 3,
        protocol: "ICMP"
      }
    })
  });

  const payload = await parseJson(response);

  if (!response.ok) {
    throw new Error(payload?.error?.message || payload?.message || "Globalping rejected the request.");
  }

  return payload;
}

async function pollMeasurement(id) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    await wait(attempt === 0 ? 1200 : 1800);

    const response = await fetch(`${API_BASE_URL}/measurements/${id}`);
    const payload = await parseJson(response);

    if (!response.ok) {
      throw new Error(payload?.error?.message || payload?.message || "Unable to fetch results.");
    }

    if (payload.status !== "in-progress") {
      return payload;
    }
  }

  throw new Error("The measurement is still running. Please try again in a moment.");
}

async function parseJson(response) {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function MeasurementResult({ measurement }) {
  const probes = measurement.results || [];

  return (
    <View style={styles.results}>
      <View style={styles.resultsHeader}>
        <View>
          <Text style={styles.resultsTitle}>Results</Text>
          <Text style={styles.resultsMeta}>
            {measurement.status} · {measurement.type} · {measurement.target}
          </Text>
        </View>
        <Text style={styles.measurementId}>{measurement.id}</Text>
      </View>

      {probes.map((probeResult, index) => (
        <ProbeResult key={`${probeResult.probe?.uuid || index}`} result={probeResult} />
      ))}
    </View>
  );
}

function ProbeResult({ result }) {
  const probe = result.probe || {};
  const stats = result.result?.stats || {};
  const timings = result.result?.timings || [];
  const location = [probe.city, probe.state, probe.country].filter(Boolean).join(", ");

  return (
    <View style={styles.resultCard}>
      <View style={styles.resultTopLine}>
        <Text style={styles.probeName}>{location || "Unknown location"}</Text>
        <Text style={styles.status}>{result.result?.status || result.status || "done"}</Text>
      </View>
      <Text style={styles.network}>{probe.network || probe.asn || "Globalping probe"}</Text>

      <View style={styles.statsGrid}>
        <Stat label="Avg" value={formatMs(stats.avg)} />
        <Stat label="Min" value={formatMs(stats.min)} />
        <Stat label="Max" value={formatMs(stats.max)} />
        <Stat label="Loss" value={formatPercent(stats.loss)} />
      </View>

      {timings.length ? (
        <Text style={styles.packetLine}>
          Packets: {timings.map((timing) => formatMs(timing.rtt)).join("  ")}
        </Text>
      ) : null}
    </View>
  );
}

function Stat({ label, value }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function formatMs(value) {
  return Number.isFinite(value) ? `${value.toFixed(1)} ms` : "-";
}

function formatPercent(value) {
  return Number.isFinite(value) ? `${value.toFixed(0)}%` : "-";
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f7f8fb"
  },
  keyboard: {
    flex: 1
  },
  content: {
    padding: 20,
    paddingBottom: 36
  },
  header: {
    marginBottom: 22
  },
  title: {
    color: "#0e1726",
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: 0
  },
  subtitle: {
    color: "#4d5b70",
    fontSize: 16,
    lineHeight: 23,
    marginTop: 8
  },
  form: {
    backgroundColor: "#ffffff",
    borderColor: "#dde3ee",
    borderRadius: 8,
    borderWidth: 1,
    padding: 16
  },
  label: {
    color: "#1d2738",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 8,
    marginTop: 12
  },
  input: {
    backgroundColor: "#f9fbff",
    borderColor: "#cfd8e6",
    borderRadius: 8,
    borderWidth: 1,
    color: "#111827",
    fontSize: 17,
    minHeight: 48,
    paddingHorizontal: 14
  },
  rowHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  selected: {
    color: "#53657d",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 12
  },
  countryList: {
    gap: 10,
    paddingVertical: 4
  },
  countryChip: {
    borderColor: "#cfd8e6",
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 62,
    minWidth: 116,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  countryChipActive: {
    backgroundColor: "#123c69",
    borderColor: "#123c69"
  },
  countryCode: {
    color: "#142033",
    fontSize: 16,
    fontWeight: "800"
  },
  countryCodeActive: {
    color: "#ffffff"
  },
  countryName: {
    color: "#59677a",
    fontSize: 12,
    marginTop: 3
  },
  countryNameActive: {
    color: "#dfe9f5"
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#d94f30",
    borderRadius: 8,
    justifyContent: "center",
    marginTop: 18,
    minHeight: 50
  },
  primaryButtonPressed: {
    backgroundColor: "#b93f26"
  },
  primaryButtonDisabled: {
    backgroundColor: "#9aa7b8"
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800"
  },
  error: {
    backgroundColor: "#fff1f0",
    borderColor: "#ffccc7",
    borderRadius: 8,
    borderWidth: 1,
    color: "#a8071a",
    marginTop: 16,
    padding: 12
  },
  results: {
    marginTop: 18
  },
  resultsHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    marginBottom: 10
  },
  resultsTitle: {
    color: "#0e1726",
    fontSize: 22,
    fontWeight: "800"
  },
  resultsMeta: {
    color: "#627086",
    fontSize: 13,
    marginTop: 4
  },
  measurementId: {
    color: "#627086",
    fontSize: 11,
    marginTop: 6
  },
  resultCard: {
    backgroundColor: "#ffffff",
    borderColor: "#dde3ee",
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    padding: 14
  },
  resultTopLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between"
  },
  probeName: {
    color: "#111827",
    flex: 1,
    fontSize: 16,
    fontWeight: "800"
  },
  status: {
    color: "#1b7f48",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  network: {
    color: "#5d6b7d",
    fontSize: 13,
    marginTop: 4
  },
  statsGrid: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14
  },
  stat: {
    backgroundColor: "#f3f6fa",
    borderRadius: 8,
    flex: 1,
    minHeight: 58,
    padding: 8
  },
  statLabel: {
    color: "#69778a",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  statValue: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 5
  },
  packetLine: {
    color: "#4d5b70",
    fontSize: 12,
    marginTop: 12
  }
});
