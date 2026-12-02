import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

export default function App() {
  const [pokemon, setPokemon] = useState([]);
  const [pesquisa, setPesquisa] = useState('');
  const [loading, setLoading] = useState(true);
  const [surpresaCarregando, setSurpresaCarregando] = useState(false);

  const [pokemonSelecionado, setPokemonSelecionado] = useState(null);
  const [favoritos, setFavoritos] = useState([]);
  const [aba, setAba] = useState('inicio');
  const [favoritosCarregados, setFavoritosCarregados] = useState(false);

  const [tipoSelecionado, setTipoSelecionado] = useState('todos');
  const [offset, setOffset] = useState(0);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [temMais, setTemMais] = useState(true);

  const [geracaoSelecionada, setGeracaoSelecionada] = useState('todas');

  // Carregar favoritos salvos
  useEffect(() => {
    async function carregarFavoritos() {
      try {
        const dados = await AsyncStorage.getItem('favoritos');

        if (dados !== null) {
          setFavoritos(JSON.parse(dados));
        }
      } catch (error) {
        console.log('Erro ao carregar favoritos:', error);
      } finally {
        setFavoritosCarregados(true);
      }
    }

    carregarFavoritos();
  }, []);

  // Salvar favoritos automaticamente
  useEffect(() => {
    async function salvarFavoritos() {
      if (!favoritosCarregados) return;

      try {
        await AsyncStorage.setItem(
          'favoritos',
          JSON.stringify(favoritos)
        );
      } catch (error) {
        console.log('Erro ao salvar favoritos:', error);
      }
    }

    salvarFavoritos();
  }, [favoritos, favoritosCarregados]);

  // Carregar mais Pokémon
  async function carregarMais() {
    if (carregandoMais || !temMais || loading) return;

    setCarregandoMais(true);

    try {
      const resposta = await fetch(
        `https://pokeapi.co/api/v2/pokemon?limit=20&offset=${offset}`
      );

      const dados = await resposta.json();

      const resultados = await Promise.all(
        dados.results.map(async (item) => {
          const response = await fetch(item.url);
          return response.json();
        })
      );

      setPokemon((atuais) => [...atuais, ...resultados]);
      setOffset((atual) => atual + resultados.length);
      setTemMais(dados.next !== null);
    } catch (error) {
      console.log('Erro ao carregar mais Pokémon:', error);
    } finally {
      setCarregandoMais(false);
    }
  }

  // Buscar os primeiros 20 Pokémon
  useEffect(() => {
    async function buscar() {
      try {
        const resposta = await fetch(
          'https://pokeapi.co/api/v2/pokemon?limit=20&offset=0'
        );

        const dados = await resposta.json();

        const resultados = await Promise.all(
          dados.results.map(async (item) => {
            const response = await fetch(item.url);
            return response.json();
          })
        );

        setPokemon(resultados);
        setOffset(20);
        setTemMais(dados.next !== null);
      } catch (error) {
        console.log('Erro ao buscar Pokémon:', error);
      } finally {
        setLoading(false);
      }
    }

    buscar();
  }, []);

  // Adicionar ou remover favorito
  function alternarFavorito(id) {
    const idPokemon = String(id);

    setFavoritos((atuais) => {
      if (atuais.includes(idPokemon)) {
        return atuais.filter((item) => item !== idPokemon);
      }

      return [...atuais, idPokemon];
    });
  }

  // Formatar nomes
  function formatarNome(nome) {
    return nome.charAt(0).toUpperCase() + nome.slice(1);
  }

  // Tipos de Pokémon
  const tiposPokemon = [
    'todos',
    'fire',
    'water',
    'grass',
    'electric',
    'psychic',
    'ice',
    'dragon',
    'ghost',
    'poison',
    'bug',
    'normal',
    'fighting',
    'rock',
    'ground',
    'fairy',
    'dark',
    'steel',
    'flying',
  ];

  const geracoesPokemon = [
    {nome: 'Todas', valor: 'todas', inicio: 1, fim: 1025},
    {nome: 'Kanto', valor: '1', inicio: 1, fim: 151},
    {nome: 'Johto', valor: '2', inicio: 152, fim: 251},
    {nome: 'Hoenn', valor: '3', inicio: 252, fim: 386},
    {nome: 'Sinnoh', valor: '4', inicio: 387, fim: 493},
    {nome: 'Unova', valor: '5', inicio: 494, fim: 649},
    { nome: 'Kalos', valor: '6', inicio: 650, fim: 721 },
    { nome: 'Alola', valor: '7', inicio: 722, fim: 809 },
    {nome: 'Galar', valor: '8', inicio: 810, fim: 905},
    { nome: 'Paldea', valor: '9', inicio: 906, fim: 1025 },
  ];

  // Selecionar uma geração e carregar os Pokémon dela
  async function selecionarGeracao(valor) {
    setGeracaoSelecionada(valor);
    setPesquisa('');
    setLoading(true);
    setTemMais(false);

    try {
      let inicio = 1;
      let fim = 20;

      if (valor !== 'todas') {
        const geracao = geracoesPokemon.find(
          (item) => item.valor === valor
        );

        if (!geracao) return;

        inicio = geracao.inicio;
        fim = geracao.fim;
      }

      const quantidade = fim - inicio + 1;
      const respostaLista = await fetch(
        `https://pokeapi.co/api/v2/pokemon?limit=${quantidade}&offset=${inicio - 1}`
      );

      if (!respostaLista.ok) {
        throw new Error('Falha ao buscar lista de Pokémon');
      }

      const dadosLista = await respostaLista.json();
      const resultados = [];

      // Buscar detalhes em blocos de 20 para não fazer muitas
      // requisições simultaneamente.
      for (let i = 0; i < dadosLista.results.length; i += 20) {
        const bloco = dadosLista.results.slice(i, i + 20);

        const detalhes = await Promise.all(
          bloco.map(async (pokemonLista) => {
            const respostaPokemon = await fetch(pokemonLista.url);

            if (!respostaPokemon.ok) {
              throw new Error('Falha ao buscar detalhes de Pokémon');
            }

            return respostaPokemon.json();
          })
        );

        resultados.push(...detalhes);
      }

      setPokemon(resultados);
      setOffset(fim);
      setTemMais(valor === 'todas');
    } catch (error) {
      console.log('Erro ao carregar geração:', error);
    } finally {
      setLoading(false);
    }
  }

  // Filtrar por nome, número e tipo
  const listaFiltrada = pokemon.filter((item) => {
    const termo = pesquisa.trim().toLowerCase();

    const correspondePesquisa =
      item.name.toLowerCase().includes(termo) ||
      String(item.id).includes(termo);

    const correspondeTipo =
      tipoSelecionado === 'todos' ||
      item.types.some(
        (tipo) => tipo.type.name === tipoSelecionado
      );

    const geracaoAtual = geracoesPokemon.find(
      (geracao) => geracao.valor === geracaoSelecionada
    );

    const correspondeGeracao =
      !geracaoAtual ||
      (item.id >= geracaoAtual.inicio &&
        item.id <= geracaoAtual.fim);

    return correspondePesquisa && correspondeTipo && correspondeGeracao;
  });

  // Mostrar apenas favoritos
  const listaFavoritos = listaFiltrada.filter((item) =>
    favoritos.includes(String(item.id))
  );

  // Escolher um Pokémon aleatório e abrir seus detalhes
  async function surpreenderComPokemon() {
    if (surpresaCarregando) return;

    setSurpresaCarregando(true);

    try {
      // A Pokédex Nacional atual possui 1025 Pokémon
      const numeroAleatorio = Math.floor(Math.random() * 1025) + 1;
      const resposta = await fetch(
        `https://pokeapi.co/api/v2/pokemon/${numeroAleatorio}/`
      );

      if (!resposta.ok) {
        throw new Error('Não foi possível buscar o Pokémon.');
      }

      const pokemonAleatorio = await resposta.json();
      setPokemonSelecionado(pokemonAleatorio);
    } catch (error) {
      console.log('Erro ao sortear Pokémon:', error);
    } finally {
      setSurpresaCarregando(false);
    }
  }

  const listaExibida =
    aba === 'inicio' ? listaFiltrada : listaFavoritos;

  // Cores suaves para cada tipo de Pokémon
  const coresTipos = {
    fire: '#FCE1D8',
    water: '#DCEEFF',
    grass: '#E1F3D8',
    electric: '#FFF3C4',
    psychic: '#F8DFF0',
    ice: '#DDF7F5',
    dragon: '#E5DDFB',
    ghost: '#E8E0F4',
    poison: '#EEDDF2',
    bug: '#EAF0CC',
    normal: '#ECEBE5',
    fighting: '#F4D8D5',
    rock: '#E9E0D2',
    ground: '#F3E2C8',
    fairy: '#F9E0E9',
    dark: '#DED9D7',
    steel: '#E1E6EA',
    flying: '#E5E8FA',
  };

  // Card Pokémon
  function CardPokemon({ item }) {
    const favorito = favoritos.includes(String(item.id));

    return (
      <View
        style={[
          styles.card,
          { backgroundColor: coresTipos[item.types[0].type.name] || '#FFFFFF' },
        ]}
      >
        <TouchableOpacity
          style={styles.coracao}
          onPress={() => alternarFavorito(item.id)}
        >
          <Text style={styles.coracaoTexto}>
            {favorito ? '❤️' : '🤍'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cardConteudo}
          onPress={() => setPokemonSelecionado(item)}
        >
          <Text style={styles.numero}>
            #{String(item.id).padStart(3, '0')}
          </Text>

          <Image
            source={{
              uri: item.sprites.other['official-artwork'].front_default,
            }}
            style={styles.imagem}
          />

          <Text style={styles.nome}>
            {formatarNome(item.name)}
          </Text>

          <Text style={styles.tipo}>
            {item.types.map((t) => t.type.name).join(' / ')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

    // Tela de detalhes
  function TelaDetalhes({ item }) {
    const favorito = favoritos.includes(String(item.id));
    const [evolucoes, setEvolucoes] = useState([]);
    const [carregandoEvolucao, setCarregandoEvolucao] = useState(true);

    useEffect(() => {
      let cancelado = false;

      async function buscarEvolucoes() {
        setCarregandoEvolucao(true);
        setEvolucoes([]);

        try {
          const respostaEspecie = await fetch(
            `https://pokeapi.co/api/v2/pokemon-species/${item.id}/`
          );

          if (!respostaEspecie.ok) {
            throw new Error('Falha ao buscar espécie');
          }

          const especie = await respostaEspecie.json();

          const respostaCadeia = await fetch(
            especie.evolution_chain.url
          );

          if (!respostaCadeia.ok) {
            throw new Error('Falha ao buscar cadeia');
          }

          const dadosCadeia = await respostaCadeia.json();
          const lista = [];

          function percorrerCadeia(cadeia, etapa = 1) {
            const id = Number(
              cadeia.species.url.split('/').filter(Boolean).pop()
            );

            lista.push({
              id,
              nome: cadeia.species.name,
              etapa,
            });

            cadeia.evolves_to.forEach((proxima) => {
              percorrerCadeia(proxima, etapa + 1);
            });
          }

          percorrerCadeia(dadosCadeia.chain);

          if (!cancelado) {
            setEvolucoes(lista);
          }
        } catch (error) {
          console.log('Erro ao buscar evoluções:', error);

          if (!cancelado) {
            setEvolucoes([]);
          }
        } finally {
          if (!cancelado) {
            setCarregandoEvolucao(false);
          }
        }
      }

      buscarEvolucoes();

      return () => {
        cancelado = true;
      };
    }, [item.id]);

    return (
      <ScrollView style={styles.detalhes}>
        <TouchableOpacity
          onPress={() => setPokemonSelecionado(null)}
        >
          <Text style={styles.voltar}>← Voltar</Text>
        </TouchableOpacity>

        <Text style={styles.numeroDetalhe}>
          #{String(item.id).padStart(3, '0')}
        </Text>

        <Text style={styles.nomeDetalhe}>
          {formatarNome(item.name)}
        </Text>

        <Image
          source={{
            uri: item.sprites.other['official-artwork'].front_default,
          }}
          style={styles.imagemDetalhe}
        />

        <TouchableOpacity
          style={styles.botaoFavorito}
          onPress={() => alternarFavorito(item.id)}
        >
          <Text style={styles.botaoFavoritoTexto}>
            {favorito
              ? '❤️ Remover dos favoritos'
              : '🤍 Adicionar aos favoritos'}
          </Text>
        </TouchableOpacity>

        <View style={styles.tiposContainer}>
          {item.types.map((tipo, index) => (
            <View
              key={index}
              style={[
                styles.tipoBadge,
                { backgroundColor: coresTipos[tipo.type.name] || '#E63946' },
              ]}
            >
              <Text style={styles.tipoTexto}>
                {formatarNome(tipo.type.name)}
              </Text>
            </View>
          ))}
        </View>

        <Text style={styles.tituloSecao}>Informações</Text>

        <View style={styles.infoContainer}>
          <View style={styles.infoCard}>
            <Text style={styles.infoValor}>
              {(item.height / 10).toFixed(1)} m
            </Text>
            <Text>Altura</Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoValor}>
              {(item.weight / 10).toFixed(1)} kg
            </Text>
            <Text>Peso</Text>
          </View>
        </View>

        <Text style={styles.tituloSecao}>Habilidades</Text>

        {item.abilities.map((habilidade, index) => (
          <Text key={index} style={styles.habilidade}>
            • {formatarNome(habilidade.ability.name)}
            {habilidade.is_hidden ? ' (Oculta)' : ''}
          </Text>
        ))}

        <Text style={styles.tituloSecao}>Estatísticas</Text>

        {item.stats.map((stat, index) => (
          <View key={index} style={styles.statContainer}>
            <Text style={styles.statNome}>
              {stat.stat.name.toUpperCase()}
            </Text>

            <View style={styles.barraFundo}>
              <View
                style={[
                  styles.barraProgresso,
                  {
                    width: `${Math.min(
                      (stat.base_stat / 200) * 100,
                      100
                    )}%`,
                  },
                ]}
              />
            </View>

            <Text style={styles.statValor}>
              {stat.base_stat}
            </Text>
          </View>
        ))}

        <View style={styles.evolucaoContainer}>
          <Text style={styles.tituloSecao}>
            Família evolutiva
          </Text>

          {carregandoEvolucao ? (
            <ActivityIndicator
              size="small"
              color="#E63946"
            />
          ) : evolucoes.length > 1 ? (
            <View style={styles.evolucaoLista}>
              {evolucoes.map((pokemonEvolucao) => (
                <View
                  key={pokemonEvolucao.id}
                  style={[
                    styles.evolucaoCard,
                    pokemonEvolucao.id === item.id &&
                      styles.evolucaoSelecionada,
                  ]}
                >
                  <Image
                    source={{
                      uri: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemonEvolucao.id}.png`,
                    }}
                    style={styles.evolucaoImagem}
                  />

                  <Text style={styles.evolucaoNome}>
                    {formatarNome(pokemonEvolucao.nome)}
                  </Text>

                  <Text style={styles.evolucaoNumero}>
                    #{String(pokemonEvolucao.id).padStart(3, '0')}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.evolucaoTexto}>
              Este Pokémon não possui evoluções conhecidas.
            </Text>
          )}
        </View>
      </ScrollView>
    );

  }
  return (
    <SafeAreaView style={styles.container}>
      {pokemonSelecionado ? (
        <TelaDetalhes item={pokemonSelecionado} />
      ) : (
        <>
          {aba === 'sobre' ? (
            <ScrollView contentContainerStyle={styles.sobreContainer}>
              <Text style={styles.sobreTitulo}>Sobre a Pokédex</Text>
              <Text style={styles.sobreTexto}>
                Bem-vindo à sua Pokédex! Aqui você pode explorar Pokémon,
                pesquisar por nome ou número, filtrar por tipo e geração,
                conhecer suas estatísticas e evoluções, além de salvar
                seus favoritos.
              </Text>
              <View style={styles.sobreCard}>
                <Text style={styles.sobreCardTitulo}>Dados Pokémon</Text>
                <Text style={styles.sobreTexto}>
                  As informações são carregadas da PokéAPI.
                </Text>
              </View>
            </ScrollView>
          ) : (
            <>
          <View style={styles.header}>
            <Text style={styles.titulo}>Pokédex</Text>
            <Text style={styles.subtitulo}>
              Explore o mundo Pokémon!
            </Text>

            <TouchableOpacity
              style={styles.botaoSurpresa}
              onPress={surpreenderComPokemon}
              disabled={surpresaCarregando}
              activeOpacity={0.8}
            >
              {surpresaCarregando ? (
                <ActivityIndicator size="small" color="#E63946" />
              ) : (
                <Text style={styles.textoBotaoSurpresa}>
                  🎲 Surpreenda-me!
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Pesquisar Pokémon..."
            value={pesquisa}
            onChangeText={setPesquisa}
          />

          {aba === 'inicio' && (
            <ScrollView
              horizontal
               showsHorizontalScrollIndicator={false}
               style={styles.filtros}
                 contentContainerStyle={styles.filtrosConteudo}
  >
          {tiposPokemon.map((tipo) => (
            <TouchableOpacity
               key={tipo}
               style={[
               styles.filtroBotao,
                tipoSelecionado === tipo && styles.filtroSelecionado,
        ]}
                onPress={() => setTipoSelecionado(tipo)}
                activeOpacity={0.7}
                >
            <Text
              style={[
              styles.filtroTexto,
              tipoSelecionado === tipo && styles.filtroTextoAtivo,
        ]}
              numberOfLines={1}
              >
          {tipo === 'todos' ? 'Todos' : formatarNome(tipo)}
        </Text>
      </TouchableOpacity>
    ))}
  </ScrollView>
 )}

          {aba === 'inicio' && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filtrosGeracao}
              contentContainerStyle={styles.filtrosConteudo}
            >
              {geracoesPokemon.map((geracao) => (
                <TouchableOpacity
                  key={geracao.valor}
                  style={[
                    styles.filtroBotao,
                    geracaoSelecionada === geracao.valor &&
                      styles.filtroSelecionado,
                  ]}
                  onPress={() => selecionarGeracao(geracao.valor)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filtroTexto,
                      geracaoSelecionada === geracao.valor &&
                        styles.filtroTextoAtivo,
                    ]}
                    numberOfLines={1}
                  >
                    {geracao.nome}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {loading || !favoritosCarregados ? (
            <ActivityIndicator
              size="large"
              color="#E63946"
            />
          ) : (
            <FlatList
              style={styles.listaPrincipal}
              data={listaExibida}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <CardPokemon item={item} />
              )}
              numColumns={2}
              columnWrapperStyle={styles.linha}
              contentContainerStyle={styles.lista}
              onEndReached={() => {
                if (
                  aba === 'inicio' &&
                  pesquisa.trim() === '' &&
                  geracaoSelecionada === 'todas'
                ) {
                  carregarMais();
                }
              }}
              onEndReachedThreshold={0.5}
              ListFooterComponent={
                carregandoMais ? (
                  <ActivityIndicator
                    size="large"
                    color="#E63946"
                    style={styles.carregandoMais}
                  />
                ) : null
              }
              ListEmptyComponent={
                <Text style={styles.vazio}>
                  {aba === 'favoritos'
                    ? 'Você ainda não tem favoritos! ❤️'
                    : 'Nenhum Pokémon encontrado!'}
                </Text>
              }
            />
          )}
            </>
          )}

          {/* Navegação inferior */}
          <View style={styles.navegacaoInferior}>
            <TouchableOpacity
              style={[styles.itemNavegacao, aba === 'inicio' && styles.itemNavegacaoAtivo]}
              onPress={() => { setAba('inicio'); setPesquisa(''); }}
            >
              <Text style={[styles.iconeNavegacao, aba === 'inicio' && styles.textoNavegacaoAtivo]}>🏠</Text>
              <Text style={[styles.textoNavegacao, aba === 'inicio' && styles.textoNavegacaoAtivo]}>Início</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.itemNavegacao, aba === 'favoritos' && styles.itemNavegacaoAtivo]}
              onPress={() => { setAba('favoritos'); setPesquisa(''); }}
            >
              <Text style={[styles.iconeNavegacao, aba === 'favoritos' && styles.textoNavegacaoAtivo]}>❤️</Text>
              <Text style={[styles.textoNavegacao, aba === 'favoritos' && styles.textoNavegacaoAtivo]}>Favoritos</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.itemNavegacao, aba === 'sobre' && styles.itemNavegacaoAtivo]}
              onPress={() => { setAba('sobre'); setPesquisa(''); }}
            >
              <Text style={[styles.iconeNavegacao, aba === 'sobre' && styles.textoNavegacaoAtivo]}>ℹ️</Text>
              <Text style={[styles.textoNavegacao, aba === 'sobre' && styles.textoNavegacaoAtivo]}>Sobre</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
    container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    paddingTop: 35,
  },

  header: {
    backgroundColor: '#E63946',
    padding: 25,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  botaoSurpresa: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 16,
    minWidth: 155,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoBotaoSurpresa: {
    color: '#E63946',
    fontSize: 15,
    fontWeight: 'bold',
  },

  titulo: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  subtitulo: {
    color: '#FFFFFF',
    fontSize: 15,
    marginTop: 5,
  },

  navegacao: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
  },

  aba: {
    padding: 12,
    borderRadius: 12,
  },

  abaAtiva: {
    backgroundColor: '#FFE0E0',
  },

  textoAba: {
    fontWeight: 'bold',
    color: '#333333',
  },

  navegacaoInferior: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    paddingVertical: 10,
    paddingBottom: 14,
    marginTop: 'auto',
  },

  itemNavegacao: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    borderRadius: 12,
  },

  itemNavegacaoAtivo: {
    backgroundColor: '#FFE0E0',
  },

  iconeNavegacao: {
    fontSize: 20,
    marginBottom: 3,
  },

  textoNavegacao: {
    fontSize: 12,
    color: '#666666',
    fontWeight: '600',
  },

  textoNavegacaoAtivo: {
    color: '#E63946',
    fontWeight: 'bold',
  },

  sobreContainer: {
    padding: 20,
    flexGrow: 1,
  },

  sobreTitulo: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#E63946',
    marginBottom: 15,
  },

  sobreTexto: {
    fontSize: 16,
    lineHeight: 24,
    color: '#444444',
  },

  sobreCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 16,
    marginTop: 20,
    elevation: 2,
  },

  sobreCardTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },

  input: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    padding: 15,
    borderRadius: 12,
    fontSize: 16,
  },

  listaPrincipal: {
    flex: 1,
  },

  lista: {
    paddingHorizontal: 12,
    paddingBottom: 30,
  },

  linha: {
    justifyContent: 'space-between',
  },

  card: {
    backgroundColor: '#FFFFFF',
    width: '48%',
    marginBottom: 15,
    padding: 12,
    borderRadius: 18,
    alignItems: 'center',
    elevation: 3,
  },

  cardConteudo: {
    alignItems: 'center',
    width: '100%',
  },

  coracao: {
    alignSelf: 'flex-end',
    padding: 5,
    zIndex: 1,
  },

  coracaoTexto: {
    fontSize: 22,
  },

  numero: {
    color: '#999999',
    fontWeight: 'bold',
  },

  imagem: {
    width: 125,
    height: 125,
    resizeMode: 'contain',
  },

  nome: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginTop: 5,
  },

  tipo: {
    color: '#777777',
    marginTop: 5,
    textTransform: 'capitalize',
  },

  vazio: {
    textAlign: 'center',
    marginTop: 30,
    fontSize: 16,
    padding: 15,
  },

  detalhes: {
    flex: 1,
    padding: 20,
  },

  voltar: {
    color: '#E63946',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  numeroDetalhe: {
    textAlign: 'center',
    color: '#999999',
    fontSize: 18,
  },

  nomeDetalhe: {
    textAlign: 'center',
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333333',
  },

  imagemDetalhe: {
    width: 230,
    height: 230,
    alignSelf: 'center',
    resizeMode: 'contain',
  },

  botaoFavorito: {
    backgroundColor: '#FFE0E0',
    padding: 14,
    borderRadius: 15,
    alignItems: 'center',
    marginVertical: 10,
  },

  botaoFavoritoTexto: {
    fontWeight: 'bold',
    color: '#D62828',
  },

  tiposContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 15,
    gap: 10,
  },

  tipoBadge: {
    backgroundColor: '#E63946',
    padding: 10,
    borderRadius: 20,
  },

  tipoTexto: {
    color: '#333333',
    fontWeight: 'bold',
  },

  tituloSecao: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333333',
    marginTop: 25,
    marginBottom: 15,
  },

  infoContainer: {
    flexDirection: 'row',
    gap: 12,
  },

  infoCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    gap: 5,
  },

  infoValor: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#E63946',
  },

  habilidade: {
    fontSize: 16,
    color: '#555555',
    marginBottom: 8,
  },

  statContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 8,
  },

  statNome: {
    width: 105,
    fontSize: 11,
    fontWeight: 'bold',
    color: '#555555',
  },

  barraFundo: {
    flex: 1,
    height: 10,
    backgroundColor: '#DDDDDD',
    borderRadius: 10,
    overflow: 'hidden',
  },

  barraProgresso: {
    height: 10,
    borderRadius: 10,
  },

  statValor: {
    width: 30,
    textAlign: 'right',
    fontWeight: 'bold',
  },

  filtros: {
  width: '100%',
  height: 55,
  flexGrow: 0,
  flexShrink: 0,
  marginBottom: 8,
},

filtrosConteudo: {
  paddingHorizontal: 15,
  alignItems: 'center',
  flexDirection: 'row',
},

filtroBotao: {
  minWidth: 90,
  height: 40,
  paddingHorizontal: 12,
  marginRight: 8,
  borderRadius: 20,
  backgroundColor: '#E8E8E8',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
},

filtroSelecionado: {
  backgroundColor: '#E3350D',
},

filtroTexto: {
  fontSize: 14,
  color: '#333333',
  fontWeight: '600',
  flexShrink: 0,
  includeFontPadding: false,
},

filtroTextoAtivo: {
  color: '#FFFFFF',
},

  carregandoMais: {
    padding: 18,
  },

  evolucaoContainer: {
    marginTop: 15,
    marginBottom: 30,
  },

  evolucaoLista: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },

  evolucaoCard: {
    backgroundColor: '#F2F2F2',
    borderRadius: 16,
    padding: 10,
    alignItems: 'center',
    width: 105,
    borderWidth: 2,
    borderColor: 'transparent',
  },

  evolucaoSelecionada: {
    borderColor: '#E63946',
    backgroundColor: '#FFF0F0',
  },

  evolucaoImagem: {
    width: 75,
    height: 75,
    resizeMode: 'contain',
  },

  evolucaoNome: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#333333',
    textTransform: 'capitalize',
    textAlign: 'center',
    marginTop: 5,
  },

  evolucaoNumero: {
    fontSize: 11,
    color: '#777777',
    marginTop: 3,
  },

  evolucaoTexto: {
    color: '#777777',
    fontSize: 14,
    textAlign: 'center',
    padding: 15,
  },

  filtrosGeracao: {
    width: '100%',
    height: 55,
    flexGrow: 0,
    flexShrink: 0,
    marginBottom: 8,
  },

});
