import { StatusBar } from "expo-status-bar";
import { ErrorCode, useIAP } from "expo-iap";
import { useEffect, useMemo, useState } from "react";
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
const MAX_PROBE_COUNT = 5;
const ALL_COUNTRIES_PRODUCT_ID = "com.derekdonyen.globalping.allcountries";
const FREE_COUNTRY_CODES = ["JP", "KR", "TW"];

const MEASUREMENT_MODES = [
  {
    key: "ping",
    label: "Ping",
    description: "Latency and packet loss"
  },
  {
    key: "mtr",
    label: "Route / AS",
    description: "Hops, ASN, loss and RTT"
  }
];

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
  const [selectedCountry, setSelectedCountry] = useState("JP");
  const [limit, setLimit] = useState("3");
  const [measurementType, setMeasurementType] = useState("ping");
  const [hasAllCountries, setHasAllCountries] = useState(false);
  const [hasRequestedProducts, setHasRequestedProducts] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [measurement, setMeasurement] = useState(null);
  const [error, setError] = useState("");

  const {
    availablePurchases,
    connected,
    fetchProducts,
    finishTransaction,
    getAvailablePurchases,
    products,
    requestPurchase,
    restorePurchases
  } = useIAP({
    onPurchaseSuccess: async (purchase) => {
      if (!isAllCountriesPurchase(purchase)) {
        return;
      }

      setHasAllCountries(true);
      await finishTransaction({ purchase, isConsumable: false });
      Alert.alert("Unlocked", "All countries are now available.");
    },
    onPurchaseError: (purchaseError) => {
      if (purchaseError.code === ErrorCode.UserCancelled) {
        return;
      }

      Alert.alert("Purchase failed", getPurchaseFailureMessage(purchaseError));
    },
    onError: (iapError) => {
      setError(iapError.message || "Unable to connect to the App Store.");
    }
  });

  const selectedCountryName = useMemo(() => {
    return COUNTRIES.find((country) => country.code === selectedCountry)?.name;
  }, [selectedCountry]);

  const visibleCountries = useMemo(() => {
    if (hasAllCountries) {
      return COUNTRIES;
    }

    return COUNTRIES.filter((country) => FREE_COUNTRY_CODES.includes(country.code));
  }, [hasAllCountries]);

  const unlockProduct = products.find((product) => product.id === ALL_COUNTRIES_PRODUCT_ID);
  const unlockPrice = unlockProduct?.displayPrice || unlockProduct?.localizedPrice || "";
  const canPurchaseAllCountries = connected && hasRequestedProducts && Boolean(unlockProduct);

  useEffect(() => {
    if (!connected) {
      return;
    }

    const loadIapProducts = async () => {
      setHasRequestedProducts(false);

      try {
        await fetchProducts({
          skus: [ALL_COUNTRIES_PRODUCT_ID],
          type: "in-app"
        });
        await getAvailablePurchases();
      } finally {
        setHasRequestedProducts(true);
      }
    };

    loadIapProducts();
  }, [connected, fetchProducts, getAvailablePurchases]);

  useEffect(() => {
    if (availablePurchases.some(isAllCountriesPurchase)) {
      setHasAllCountries(true);
    }
  }, [availablePurchases]);

  const createMeasurement = async () => {
    const cleanTarget = target.trim();
    const parsedLimit = Number.parseInt(limit, 10);

    if (!cleanTarget) {
      Alert.alert("Target required", "Please enter an IP address or domain.");
      return;
    }

    if (!hasAllCountries && !FREE_COUNTRY_CODES.includes(selectedCountry)) {
      Alert.alert("Locked country", "Purchase All Countries to measure from this location.");
      return;
    }

    if (!Number.isFinite(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_PROBE_COUNT) {
      Alert.alert("Invalid probe count", `Choose between 1 and ${MAX_PROBE_COUNT} probes.`);
      return;
    }

    setIsLoading(true);
    setError("");
    setMeasurement(null);

    try {
      const created = await postMeasurement(cleanTarget, selectedCountry, parsedLimit, measurementType);
      const result = await pollMeasurement(created.id);
      setMeasurement(result);
    } catch (requestError) {
      setError(requestError.message || "Unable to run the measurement.");
    } finally {
      setIsLoading(false);
    }
  };

  const buyAllCountries = async () => {
    if (!connected) {
      Alert.alert("App Store unavailable", "Please try again when the App Store connection is ready.");
      return;
    }

    if (!unlockProduct) {
      Alert.alert(
        "Product unavailable",
        `The App Store cannot find ${ALL_COUNTRIES_PRODUCT_ID}. Check that this exact Product ID exists as a non-consumable in App Store Connect and is ready for sandbox/TestFlight testing.`
      );
      return;
    }

    await requestPurchase({
      type: "in-app",
      request: {
        apple: {
          sku: ALL_COUNTRIES_PRODUCT_ID,
          quantity: 1
        }
      }
    });
  };

  const restoreAllCountries = async () => {
    setIsRestoring(true);
    setError("");

    try {
      await restorePurchases();
      await getAvailablePurchases();
    } catch (restoreError) {
      Alert.alert("Restore failed", restoreError.message || "Unable to restore purchases.");
    } finally {
      setIsRestoring(false);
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
              Run latency, route and AS checks from Globalping probes in a selected country.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Mode</Text>
            <View style={styles.modeSelector}>
              {MEASUREMENT_MODES.map((mode) => {
                const active = mode.key === measurementType;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    key={mode.key}
                    onPress={() => {
                      setMeasurementType(mode.key);
                      setMeasurement(null);
                      setError("");
                    }}
                    style={[styles.modeButton, active && styles.modeButtonActive]}
                  >
                    <Text style={[styles.modeLabel, active && styles.modeLabelActive]}>
                      {mode.label}
                    </Text>
                    <Text style={[styles.modeDescription, active && styles.modeDescriptionActive]}>
                      {mode.description}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <EntitlementPanel
              connected={connected}
              canPurchase={canPurchaseAllCountries}
              hasAllCountries={hasAllCountries}
              hasRequestedProducts={hasRequestedProducts}
              isRestoring={isRestoring}
              onPurchase={buyAllCountries}
              onRestore={restoreAllCountries}
              price={unlockPrice}
            />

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
              {visibleCountries.map((country) => {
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
              maxLength={1}
              onChangeText={setLimit}
              style={styles.input}
              value={limit}
            />
            <Text style={styles.helperText}>Maximum {MAX_PROBE_COUNT} probes per measurement.</Text>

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
                <Text style={styles.primaryButtonText}>
                  {measurementType === "ping" ? "Run ping" : "Trace route"}
                </Text>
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

function EntitlementPanel({
  canPurchase,
  connected,
  hasAllCountries,
  hasRequestedProducts,
  isRestoring,
  onPurchase,
  onRestore,
  price
}) {
  if (hasAllCountries) {
    return (
      <View style={styles.entitlementPanelUnlocked}>
        <Text style={styles.entitlementTitle}>All countries unlocked</Text>
        <Text style={styles.entitlementText}>Every Globalping country in the app is available.</Text>
      </View>
    );
  }

  return (
    <View style={styles.entitlementPanel}>
      <View style={styles.entitlementCopy}>
        <Text style={styles.entitlementTitle}>Free countries: JP, KR, TW</Text>
        <Text style={styles.entitlementText}>Unlock all country probes with a one-time purchase.</Text>
      </View>
      <View style={styles.entitlementActions}>
        <Pressable
          accessibilityRole="button"
          disabled={!canPurchase}
          onPress={onPurchase}
          style={[styles.unlockButton, !canPurchase && styles.secondaryButtonDisabled]}
        >
          <Text style={styles.unlockButtonText}>{getUnlockButtonLabel(connected, hasRequestedProducts, price)}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={isRestoring}
          onPress={onRestore}
          style={[styles.restoreButton, isRestoring && styles.secondaryButtonDisabled]}
        >
          <Text style={styles.restoreButtonText}>{isRestoring ? "Restoring..." : "Restore"}</Text>
        </Pressable>
      </View>
      {connected && hasRequestedProducts && !price ? (
        <Text style={styles.iapWarning}>
          Product unavailable: {ALL_COUNTRIES_PRODUCT_ID}
        </Text>
      ) : null}
    </View>
  );
}

async function postMeasurement(target, country, limit, type) {
  const measurementOptions =
    type === "ping"
      ? {
          packets: 3
        }
      : {
          packets: 3,
          protocol: "ICMP"
        };

  const response = await fetch(`${API_BASE_URL}/measurements`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      target,
      type,
      locations: [{ country, limit }],
      measurementOptions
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
  const location = [probe.city, probe.state, probe.country].filter(Boolean).join(", ");
  const testResult = result.result || {};

  return (
    <View style={styles.resultCard}>
      <View style={styles.resultTopLine}>
        <Text style={styles.probeName}>{location || "Unknown location"}</Text>
        <Text style={styles.status}>{testResult.status || result.status || "done"}</Text>
      </View>
      <Text style={styles.network}>
        {probe.network || "Globalping probe"}
        {probe.asn ? ` · AS${probe.asn}` : ""}
      </Text>

      {result.result?.hops ? (
        <RouteResult result={testResult} />
      ) : (
        <PingResult result={testResult} />
      )}
    </View>
  );
}

function PingResult({ result }) {
  const stats = result.stats || {};
  const timings = result.timings || [];

  return (
    <>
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
    </>
  );
}

function RouteResult({ result }) {
  const hops = result.hops || [];

  if (!hops.length) {
    return <Text style={styles.emptyRoute}>No route hops returned for this probe.</Text>;
  }

  return (
    <View style={styles.hopList}>
      {hops.map((hop, index) => (
        <HopRow hop={hop} hopNumber={index + 1} key={`${index}-${hop.resolvedAddress || "hop"}`} />
      ))}
    </View>
  );
}

function HopRow({ hop, hopNumber }) {
  const stats = hop.stats || {};
  const timings = hop.timings || [];
  const asnText = formatAsn(hop.asn);
  const timingText = Number.isFinite(stats.avg)
    ? `Avg ${formatMs(stats.avg)}`
    : timings.length
      ? timings.map((timing) => formatMs(timing.rtt)).join("  ")
      : "No RTT";
  const address = hop.resolvedAddress || "No reply";
  const hostname = hop.resolvedHostname && hop.resolvedHostname !== address ? hop.resolvedHostname : "";

  return (
    <View style={styles.hopRow}>
      <Text style={styles.hopNumber}>{hopNumber}</Text>
      <View style={styles.hopBody}>
        <Text style={styles.hopAddress}>{address}</Text>
        {hostname ? <Text style={styles.hopHostname}>{hostname}</Text> : null}
        <View style={styles.hopMetaRow}>
          <Text style={styles.hopMeta}>{asnText}</Text>
          <Text style={styles.hopMeta}>{timingText}</Text>
          {Number.isFinite(stats.loss) ? (
            <Text style={styles.hopMeta}>Loss {formatPercent(stats.loss)}</Text>
          ) : null}
        </View>
      </View>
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

function formatAsn(value) {
  if (Array.isArray(value) && value.length) {
    return value.map((asn) => `AS${asn}`).join(", ");
  }

  if (Number.isFinite(value)) {
    return `AS${value}`;
  }

  return "AS unknown";
}

function isAllCountriesPurchase(purchase) {
  return getPurchaseProductId(purchase) === ALL_COUNTRIES_PRODUCT_ID;
}

function getPurchaseProductId(purchase) {
  return purchase?.productId || purchase?.id || purchase?.productIds?.[0] || "";
}

function getUnlockButtonLabel(connected, hasRequestedProducts, price) {
  if (!connected) {
    return "Connecting";
  }

  if (!hasRequestedProducts) {
    return "Loading";
  }

  return `Unlock ${price || ""}`;
}

function getPurchaseFailureMessage(purchaseError) {
  const message = purchaseError?.message || "Unable to complete purchase.";

  if (message.toLowerCase().includes("sku not found")) {
    return `The App Store could not find ${ALL_COUNTRIES_PRODUCT_ID}. Create this exact Product ID as a non-consumable in App Store Connect, complete pricing/localization, and make sure agreements/tax/banking are active before testing again.`;
  }

  return message;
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
  entitlementPanel: {
    backgroundColor: "#f9fbff",
    borderColor: "#d8e2f0",
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
    marginTop: 16,
    padding: 12
  },
  entitlementPanelUnlocked: {
    backgroundColor: "#eefbf4",
    borderColor: "#bfe8d0",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 16,
    padding: 12
  },
  entitlementCopy: {
    gap: 4
  },
  entitlementTitle: {
    color: "#142033",
    fontSize: 14,
    fontWeight: "800"
  },
  entitlementText: {
    color: "#59677a",
    fontSize: 12,
    lineHeight: 17
  },
  entitlementActions: {
    flexDirection: "row",
    gap: 8
  },
  unlockButton: {
    alignItems: "center",
    backgroundColor: "#123c69",
    borderRadius: 8,
    flex: 1,
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 12
  },
  unlockButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800"
  },
  restoreButton: {
    alignItems: "center",
    borderColor: "#cfd8e6",
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 12
  },
  restoreButtonText: {
    color: "#123c69",
    fontSize: 13,
    fontWeight: "800"
  },
  iapWarning: {
    color: "#a15c00",
    fontSize: 11,
    fontWeight: "700",
    lineHeight: 16
  },
  secondaryButtonDisabled: {
    opacity: 0.5
  },
  modeSelector: {
    flexDirection: "row",
    gap: 8
  },
  modeButton: {
    borderColor: "#cfd8e6",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minHeight: 72,
    padding: 10
  },
  modeButtonActive: {
    backgroundColor: "#123c69",
    borderColor: "#123c69"
  },
  modeLabel: {
    color: "#142033",
    fontSize: 15,
    fontWeight: "800"
  },
  modeLabelActive: {
    color: "#ffffff"
  },
  modeDescription: {
    color: "#59677a",
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4
  },
  modeDescriptionActive: {
    color: "#dfe9f5"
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
  helperText: {
    color: "#687789",
    fontSize: 12,
    marginTop: 7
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
  },
  emptyRoute: {
    color: "#627086",
    fontSize: 13,
    marginTop: 12
  },
  hopList: {
    gap: 10,
    marginTop: 14
  },
  hopRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10
  },
  hopNumber: {
    backgroundColor: "#e9f0f8",
    borderRadius: 8,
    color: "#123c69",
    fontSize: 12,
    fontWeight: "800",
    minWidth: 28,
    paddingVertical: 7,
    textAlign: "center"
  },
  hopBody: {
    borderBottomColor: "#edf1f6",
    borderBottomWidth: 1,
    flex: 1,
    paddingBottom: 10
  },
  hopAddress: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "800"
  },
  hopHostname: {
    color: "#5d6b7d",
    fontSize: 12,
    marginTop: 3
  },
  hopMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 7
  },
  hopMeta: {
    backgroundColor: "#f3f6fa",
    borderRadius: 8,
    color: "#425168",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 5
  }
});
