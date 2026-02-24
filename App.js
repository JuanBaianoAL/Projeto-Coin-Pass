import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, Image, StyleSheet, ActivityIndicator, StatusBar, TextInput, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons'; // Ícones gratuitos do Expo

export default function App() {
  const [moedas, setMoedas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [busca, setBusca] = useState('');
  
  // Novos Estados
  const [favoritos, setFavoritos] = useState([]); // Guarda os IDs das moedas favoritas
  const [filtroAtivo, setFiltroAtivo] = useState('todos'); // Pode ser: 'todos', 'altas', 'baixas', 'favoritos'

  // Carregar os favoritos guardados na memória do telemóvel ao iniciar a app
  useEffect(() => {
    const carregarFavoritos = async () => {
      try {
        const favoritosGuardados = await AsyncStorage.getItem('@moedas_favoritas');
        if (favoritosGuardados !== null) {
          setFavoritos(JSON.parse(favoritosGuardados));
        }
      } catch (e) {
        console.error('Erro ao carregar favoritos', e);
      }
    };
    carregarFavoritos();
  }, []);

  // Função para adicionar ou remover um favorito e guardar na memória
  const alternarFavorito = async (idMoeda) => {
    let novaListaFavoritos;
    
    if (favoritos.includes(idMoeda)) {
      // Se já é favorito, remove
      novaListaFavoritos = favoritos.filter(id => id !== idMoeda);
    } else {
      // Se não é, adiciona
      novaListaFavoritos = [...favoritos, idMoeda];
    }
    
    setFavoritos(novaListaFavoritos); // Atualiza o ecrã
    
    try {
      await AsyncStorage.setItem('@moedas_favoritas', JSON.stringify(novaListaFavoritos)); // Guarda na memória
    } catch (e) {
      console.error('Erro ao guardar favorito', e);
    }
  };

  const buscarMoedas = async (isRefresh = false) => {
    if (isRefresh) setAtualizando(true);
    try {
      const resposta = await fetch(
        'https://api.coingecko.com/api/v3/coins/markets?vs_currency=brl&order=market_cap_desc&per_page=50&page=1&sparkline=false'
      );
      const dados = await resposta.json();
      setMoedas(dados);
    } catch (erro) {
      console.error('Erro ao buscar as moedas:', erro);
    } finally {
      setCarregando(false);
      if (isRefresh) setAtualizando(false);
    }
  };

  useEffect(() => {
    buscarMoedas();
    const intervalo = setInterval(() => buscarMoedas(), 60000);
    return () => clearInterval(intervalo);
  }, []);

  // Lógica Mestre de Filtros e Pesquisa
  let moedasExibidas = moedas.filter((moeda) => 
    moeda.name.toLowerCase().includes(busca.toLowerCase()) || 
    moeda.symbol.toLowerCase().includes(busca.toLowerCase())
  );

  if (filtroAtivo === 'altas') {
    moedasExibidas = [...moedasExibidas].sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);
  } else if (filtroAtivo === 'baixas') {
    moedasExibidas = [...moedasExibidas].sort((a, b) => a.price_change_percentage_24h - b.price_change_percentage_24h);
  } else if (filtroAtivo === 'favoritos') {
    moedasExibidas = moedasExibidas.filter((moeda) => favoritos.includes(moeda.id));
  }

  // Componente de Botão de Filtro
  const BotaoFiltro = ({ titulo, valor }) => (
    <TouchableOpacity 
      style={[styles.botaoFiltro, filtroAtivo === valor && styles.botaoFiltroAtivo]}
      onPress={() => setFiltroAtivo(valor)}
    >
      <Text style={[styles.textoFiltro, filtroAtivo === valor && styles.textoFiltroAtivo]}>
        {titulo}
      </Text>
    </TouchableOpacity>
  );

  const renderizarMoeda = ({ item }) => {
    const isFavorito = favoritos.includes(item.id);

    return (
      <View style={styles.card}>
        <View style={styles.infoMoeda}>
          <TouchableOpacity onPress={() => alternarFavorito(item.id)} style={styles.botaoEstrela}>
            <Ionicons name={isFavorito ? "star" : "star-outline"} size={22} color={isFavorito ? "#FFD700" : "#888"} />
          </TouchableOpacity>
          <Image source={{ uri: item.image }} style={styles.logo} />
          <View>
            <Text style={styles.nome}>{item.name}</Text>
            <Text style={styles.simbolo}>{item.symbol.toUpperCase()}</Text>
          </View>
        </View>
        
        <View style={styles.infoPreco}>
          <Text style={styles.preco}>
            {Number(item.current_price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </Text>
          <Text style={[
            styles.variacao, 
            { color: item.price_change_percentage_24h > 0 ? '#4caf50' : '#f44336' }
          ]}>
            {item.price_change_percentage_24h > 0 ? '+' : ''}{item.price_change_percentage_24h?.toFixed(2)}%
          </Text>
        </View>
      </View>
    );
  };

  const renderizarResumo = () => (
    <View style={styles.resumoContainer}>
      <Text style={styles.resumoTitulo}>📚 Entendendo o Mercado de criptomoedas</Text>
      <Text style={styles.resumoTexto}><Text style={styles.resumoDestaque}>Bitcoin (BTC):</Text> A primeira criptomoeda do mundo, criada em 2008. limitada
      em 21 milhões de moedas</Text>
      <Text style={styles.resumoTexto}><Text style={styles.resumoDestaque}>Ethereum (ETH):</Text> Plataforma global para contratos inteligentes.</Text>
      <Text style={styles.resumoDestaque}>Vitor</Text> <Text style={styles.resumoTexto}>Vitor vai roubar os Bitcoins</Text>
      
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#121212" /> 
      
      <Text style={styles.titulo}>Mercado Crypto 🚀</Text>

      <TextInput
        style={styles.inputPesquisa}
        placeholder="Pesquisar moeda (ex: Bitcoin...)"
        placeholderTextColor="#888"
        value={busca}
        onChangeText={setBusca}
      />

      {/* BARRA DE FILTROS RÁPIDOS */}
      <View style={styles.containerFiltros}>
        <BotaoFiltro titulo="Top 100" valor="todos" />
        <BotaoFiltro titulo="Maiores Altas 🟢" valor="altas" />
        <BotaoFiltro titulo="Maiores Quedas 🔴" valor="baixas" />
        <BotaoFiltro titulo="Favoritos ⭐" valor="favoritos" />
      </View>

      {carregando ? (
        <ActivityIndicator size="large" color="#4caf50" style={{marginTop: 50}} />
      ) : (
        <FlatList
          data={moedasExibidas}
          keyExtractor={(item) => item.id}
          renderItem={renderizarMoeda}
          showsVerticalScrollIndicator={false}
          onRefresh={() => buscarMoedas(true)}
          refreshing={atualizando}
          ListFooterComponent={renderizarResumo}
          contentContainerStyle={{ paddingBottom: 30 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', paddingTop: 60, paddingHorizontal: 20 },
  titulo: { fontSize: 26, fontWeight: '900', marginBottom: 15, textAlign: 'center', color: '#ffffff' },
  inputPesquisa: { backgroundColor: '#1e1e1e', color: '#ffffff', paddingHorizontal: 15, paddingVertical: 12, borderRadius: 10, fontSize: 16, marginBottom: 15, borderWidth: 1, borderColor: '#333' },
  
  // Estilos dos Filtros
  containerFiltros: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 15, gap: 10 },
  botaoFiltro: { backgroundColor: '#1e1e1e', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: '#333' },
  botaoFiltroAtivo: { backgroundColor: '#4caf50', borderColor: '#4caf50' },
  textoFiltro: { color: '#a0a0a0', fontSize: 13, fontWeight: 'bold' },
  textoFiltroAtivo: { color: '#ffffff' },

  card: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#1e1e1e', padding: 18, marginBottom: 15, borderRadius: 16, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5 },
  infoMoeda: { flexDirection: 'row', alignItems: 'center' },
  botaoEstrela: { marginRight: 10 },
  logo: { width: 40, height: 40, marginRight: 10 },
  nome: { fontSize: 16, fontWeight: 'bold', color: '#ffffff' },
  simbolo: { fontSize: 13, color: '#a0a0a0', marginTop: 2 },
  infoPreco: { alignItems: 'flex-end', justifyContent: 'center' },
  preco: { fontSize: 16, fontWeight: 'bold', color: '#ffffff' },
  variacao: { fontSize: 14, fontWeight: 'bold', marginTop: 4 },
  
  resumoContainer: { backgroundColor: '#1a1a1a', padding: 20, borderRadius: 16, marginTop: 10, marginBottom: 20, borderWidth: 1, borderColor: '#333' },
  resumoTitulo: { fontSize: 20, fontWeight: 'bold', color: '#4caf50', marginBottom: 15, textAlign: 'center' },
  resumoTexto: { fontSize: 15, color: '#d0d0d0', marginBottom: 12, lineHeight: 22 },
  resumoDestaque: { fontWeight: 'bold', color: '#ffffff' }
});