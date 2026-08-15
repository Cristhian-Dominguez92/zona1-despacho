import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { fetchAreaBarrios } from '../services/dataService';
import { AreaBarrio, Ciudad } from '../types';

const CIUDADES: { id: Ciudad; disponible: boolean }[] = [
  { id: 'Asunción', disponible: true },
  { id: 'Lambaré', disponible: false },
];

export default function HomeScreen() {
  const [data, setData] = useState<AreaBarrio[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [usandoRespaldo, setUsandoRespaldo] = useState(false);
  const [ciudad, setCiudad] = useState<Ciudad>('Asunción');
  const [areaSeleccionada, setAreaSeleccionada] = useState<number | null>(null);

  const cargarDatos = async () => {
    const result = await fetchAreaBarrios();
    setData(result.data);
    setUsandoRespaldo(result.fromCache);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await cargarDatos();
      setLoading(false);
    })();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await cargarDatos();
    setRefreshing(false);
  };

  const areasDeCiudad = useMemo(() => {
    const porArea = new Map<number, string>();
    for (const row of data) {
      if (row.ciudad !== ciudad) continue;
      if (!porArea.has(row.area)) porArea.set(row.area, row.nombreArea);
    }
    return Array.from(porArea.entries())
      .map(([area, nombreArea]) => ({ area, nombreArea }))
      .sort((a, b) => a.area - b.area);
  }, [data, ciudad]);

  const barriosDeArea = useMemo(() => {
    if (areaSeleccionada === null) return [];
    return data
      .filter((row) => row.ciudad === ciudad && row.area === areaSeleccionada)
      .map((row) => row.barrio)
      .sort((a, b) => a.localeCompare(b, 'es'));
  }, [data, ciudad, areaSeleccionada]);

  const areaActual = areasDeCiudad.find((a) => a.area === areaSeleccionada);

  const seleccionarCiudad = (nueva: Ciudad) => {
    setCiudad(nueva);
    setAreaSeleccionada(null);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Cargando áreas y barrios…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Zona 1 · Despacho</Text>
        {usandoRespaldo && (
          <Text style={styles.warning}>Mostrando datos guardados (sin conexión al Sheet)</Text>
        )}
      </View>

      <View style={styles.ciudadTabs}>
        {CIUDADES.map(({ id, disponible }) => {
          const activa = id === ciudad;
          return (
            <Pressable
              key={id}
              disabled={!disponible}
              onPress={() => seleccionarCiudad(id)}
              style={[
                styles.ciudadTab,
                activa && styles.ciudadTabActiva,
                !disponible && styles.ciudadTabDeshabilitada,
              ]}
            >
              <Text
                style={[
                  styles.ciudadTabText,
                  activa && styles.ciudadTabTextActiva,
                  !disponible && styles.ciudadTabTextDeshabilitada,
                ]}
              >
                {id}
                {!disponible ? ' (próximamente)' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {areaSeleccionada === null ? (
        <FlatList
          data={areasDeCiudad}
          keyExtractor={(item) => String(item.area)}
          numColumns={2}
          columnWrapperStyle={styles.areaRow}
          contentContainerStyle={styles.areaGrid}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <Pressable
              style={styles.areaCard}
              onPress={() => setAreaSeleccionada(item.area)}
            >
              <Text style={styles.areaCardNumero}>Área {item.area}</Text>
              <Text style={styles.areaCardNombre}>{item.nombreArea}</Text>
            </Pressable>
          )}
        />
      ) : (
        <View style={styles.listaContainer}>
          <Pressable onPress={() => setAreaSeleccionada(null)} style={styles.volverBtn}>
            <Text style={styles.volverBtnText}>‹ Volver a áreas</Text>
          </Pressable>

          <Text style={styles.listaTitulo}>
            Área {areaActual?.area} · {areaActual?.nombreArea}
          </Text>

          <FlatList
            data={barriosDeArea}
            keyExtractor={(item) => item}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            renderItem={({ item }) => (
              <View style={styles.barrioItem}>
                <Text style={styles.barrioText}>{item}</Text>
              </View>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0f172a',
  },
  warning: {
    marginTop: 4,
    fontSize: 12,
    color: '#b45309',
  },
  ciudadTabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 12,
  },
  ciudadTab: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
  },
  ciudadTabActiva: {
    backgroundColor: '#2563eb',
  },
  ciudadTabDeshabilitada: {
    opacity: 0.5,
  },
  ciudadTabText: {
    color: '#334155',
    fontWeight: '600',
  },
  ciudadTabTextActiva: {
    color: '#fff',
  },
  ciudadTabTextDeshabilitada: {
    color: '#64748b',
  },
  areaGrid: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  areaRow: {
    gap: 12,
  },
  areaCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 20,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  areaCardNumero: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2563eb',
  },
  areaCardNombre: {
    marginTop: 4,
    fontSize: 13,
    color: '#475569',
  },
  listaContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  volverBtn: {
    marginBottom: 8,
  },
  volverBtnText: {
    color: '#2563eb',
    fontWeight: '600',
    fontSize: 15,
  },
  listaTitulo: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
  },
  barrioItem: {
    paddingVertical: 12,
  },
  barrioText: {
    fontSize: 16,
    color: '#0f172a',
  },
  separator: {
    height: 1,
    backgroundColor: '#e2e8f0',
  },
});
