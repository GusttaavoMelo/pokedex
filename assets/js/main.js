document.addEventListener('DOMContentLoaded', function() {
            // Configurações
            const POKEMONS_PER_PAGE = 20;
            let currentPage = 1;
            let totalPokemons = 0;
            let allPokemons = [];
            let filteredPokemons = [];
            let pokemonDetailsCache = {};
            let activeTypeFilter = null;
            let searchTerm = '';
            
            // Elementos DOM
            const pokemonList = document.getElementById('pokemonList');
            const pokemonCount = document.getElementById('pokemonCount');
            const searchInput = document.getElementById('searchInput');
            const searchButton = document.getElementById('searchButton');
            const typeFilters = document.getElementById('typeFilters');
            const prevPage = document.getElementById('prevPage');
            const nextPage = document.getElementById('nextPage');
            const pageInfo = document.getElementById('pageInfo');
            const loadMore = document.getElementById('loadMore');
            const loadMoreContainer = document.getElementById('loadMoreContainer');
            const pokemonModal = document.getElementById('pokemonModal');
            const closeModal = document.getElementById('closeModal');
            const modalContent = document.getElementById('modalContent');
            
            // Inicialização
            init();
            
            // Função de inicialização
            async function init() {
                await fetchAllPokemons();
                createTypeFilters();
                renderPokemons();
                
                // Configurar eventos
                setupEventListeners();
            }
            
            // Configurar listeners de eventos
            function setupEventListeners() {
                // Paginação
                prevPage.addEventListener('click', () => {
                    if (currentPage > 1) {
                        currentPage--;
                        renderPokemons();
                    }
                });
                
                nextPage.addEventListener('click', () => {
                    const totalPages = Math.ceil(filteredPokemons.length / POKEMONS_PER_PAGE);
                    if (currentPage < totalPages) {
                        currentPage++;
                        renderPokemons();
                    }
                });
                
                // Busca
                searchButton.addEventListener('click', () => {
                    searchTerm = searchInput.value.trim().toLowerCase();
                    currentPage = 1;
                    filterPokemons();
                });
                
                searchInput.addEventListener('keyup', (e) => {
                    if (e.key === 'Enter') {
                        searchTerm = searchInput.value.trim().toLowerCase();
                        currentPage = 1;
                        filterPokemons();
                    }
                });
                
                // Carregar mais
                loadMore.addEventListener('click', () => {
                    currentPage++;
                    renderPokemons();
                });
                
                // Modal
                closeModal.addEventListener('click', () => {
                    pokemonModal.classList.add('hidden');
                });
                
                // Infinite scroll
                window.addEventListener('scroll', () => {
                    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
                    
                    if (scrollTop + clientHeight >= scrollHeight - 5) {
                        const totalPages = Math.ceil(filteredPokemons.length / POKEMONS_PER_PAGE);
                        if (currentPage < totalPages) {
                            currentPage++;
                            renderPokemons(true);
                        }
                    }
                });
            }
            
            // Buscar todos os Pokémon da API
            async function fetchAllPokemons() {
                try {
                    const response = await fetch('https://pokeapi.co/api/v2/pokemon?limit=1000');
                    const data = await response.json();
                    allPokemons = data.results;
                    totalPokemons = allPokemons.length;
                    filteredPokemons = [...allPokemons];
                    updatePokemonCount();
                } catch (error) {
                    console.error('Erro ao buscar Pokémon:', error);
                    pokemonList.innerHTML = `
                        <div class="col-span-full text-center py-12">
                            <i class="fas fa-exclamation-triangle text-red-500 text-4xl mb-4"></i>
                            <p class="text-red-500">Erro ao carregar Pokémons. Por favor, tente novamente mais tarde.</p>
                        </div>
                    `;
                }
            }
            
            // Criar filtros por tipo
            async function createTypeFilters() {
                try {
                    const response = await fetch('https://pokeapi.co/api/v2/type');
                    const data = await response.json();
                    
                    // Adicionar filtro "Todos"
                    const allButton = document.createElement('button');
                    allButton.textContent = 'Todos';
                    allButton.className = 'px-4 py-2 bg-gray-200 rounded-full hover:bg-gray-300 transition active';
                    allButton.addEventListener('click', () => {
                        document.querySelectorAll('#typeFilters button').forEach(btn => btn.classList.remove('active'));
                        allButton.classList.add('active');
                        activeTypeFilter = null;
                        currentPage = 1;
                        filterPokemons();
                    });
                    typeFilters.appendChild(allButton);
                    
                    // Adicionar filtros para cada tipo
                    data.results.forEach(type => {
                        if (type.name !== 'unknown' && type.name !== 'shadow') {
                            const typeButton = document.createElement('button');
                            typeButton.textContent = type.name.charAt(0).toUpperCase() + type.name.slice(1);
                            typeButton.className = `px-4 py-2 rounded-full text-white hover:opacity-90 transition ${getTypeColorClass(type.name)}`;
                            
                            typeButton.addEventListener('click', () => {
                                document.querySelectorAll('#typeFilters button').forEach(btn => btn.classList.remove('active'));
                                typeButton.classList.add('active');
                                activeTypeFilter = type.name;
                                currentPage = 1;
                                filterPokemons();
                            });
                            
                            typeFilters.appendChild(typeButton);
                        }
                    });
                } catch (error) {
                    console.error('Erro ao buscar tipos:', error);
                }
            }
            
            // Filtrar Pokémon por tipo e/ou busca
            async function filterPokemons() {
                filteredPokemons = [...allPokemons];
                
                // Aplicar filtro de tipo
                if (activeTypeFilter) {
                    try {
                        const response = await fetch(`https://pokeapi.co/api/v2/type/${activeTypeFilter}`);
                        const data = await response.json();
                        
                        filteredPokemons = data.pokemon.map(p => ({
                            name: p.pokemon.name,
                            url: p.pokemon.url
                        }));
                    } catch (error) {
                        console.error('Erro ao filtrar por tipo:', error);
                    }
                }
                
                // Aplicar filtro de busca
                if (searchTerm) {
                    filteredPokemons = filteredPokemons.filter(pokemon => 
                        pokemon.name.toLowerCase().includes(searchTerm)
                    );
                }
                
                updatePokemonCount();
                renderPokemons();
            }
            
            // Renderizar Pokémon na página atual
            async function renderPokemons(append = false) {
                if (!append) {
                    pokemonList.innerHTML = '';
                    window.scrollTo(0, 0);
                }
                
                const startIndex = (currentPage - 1) * POKEMONS_PER_PAGE;
                const endIndex = startIndex + POKEMONS_PER_PAGE;
                const pokemonsToRender = filteredPokemons.slice(startIndex, endIndex);
                
                // Mostrar loading se for a primeira página
                if (!append && pokemonList.children.length === 0) {
                    pokemonList.innerHTML = `
                        <div class="col-span-full text-center py-12">
                            <div class="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                            <p class="mt-4 text-gray-600">Carregando Pokémons...</p>
                        </div>
                    `;
                }
                
                // Carregar detalhes de cada Pokémon
                const pokemonCards = await Promise.all(pokemonsToRender.map(async (pokemon, index) => {
                    const details = await fetchPokemonDetails(pokemon.url);
                    return createPokemonCard(details);
                }));
                
                // Se estiver adicionando (infinite scroll), apenas acrescentar
                if (append) {
                    pokemonCards.forEach(card => {
                        pokemonList.appendChild(card);
                    });
                } else {
                    pokemonList.innerHTML = '';
                    pokemonCards.forEach(card => {
                        pokemonList.appendChild(card);
                    });
                }
                
                // Atualizar controles de paginação
                updatePaginationControls();
            }
            
            // Buscar detalhes de um Pokémon
            async function fetchPokemonDetails(url) {
                // Verificar se já temos no cache
                const cached = pokemonDetailsCache[url];
                if (cached) return cached;
                
                try {
                    const response = await fetch(url);
                    const data = await response.json();
                    
                    // Buscar espécie para obter descrição
                    let description = 'Sem descrição disponível.';
                    try {
                        const speciesResponse = await fetch(data.species.url);
                        const speciesData = await speciesResponse.json();
                        
                        const flavorText = speciesData.flavor_text_entries.find(
                            entry => entry.language.name === 'pt'
                        ) || speciesData.flavor_text_entries.find(
                            entry => entry.language.name === 'en'
                        );
                        
                        if (flavorText) {
                            description = flavorText.flavor_text.replace(/\n/g, ' ');
                        }
                    } catch (error) {
                        console.error('Erro ao buscar descrição:', error);
                    }
                    
                    // Formatar dados
                    const pokemonDetails = {
                        id: data.id,
                        name: data.name,
                        image: data.sprites.other['official-artwork'].front_default || 
                              data.sprites.other['dream_world'].front_default ||
                              data.sprites.front_default,
                        types: data.types.map(t => t.type.name),
                        stats: data.stats.map(s => ({
                            name: s.stat.name,
                            value: s.base_stat
                        })),
                        height: data.height / 10, // em metros
                        weight: data.weight / 10, // em kg
                        abilities: data.abilities.map(a => a.ability.name),
                        description: description,
                        moves: data.moves.slice(0, 5).map(m => m.move.name) // Limitar a 5 movimentos
                    };
                    
                    // Adicionar ao cache
                    pokemonDetailsCache[url] = pokemonDetails;
                    
                    return pokemonDetails;
                } catch (error) {
                    console.error('Erro ao buscar detalhes do Pokémon:', error);
                    return null;
                }
            }
            
            // Criar card de Pokémon
            function createPokemonCard(pokemon) {
                if (!pokemon) return document.createElement('div'); // Retornar div vazia em caso de erro
                
                const card = document.createElement('div');
                card.className = 'rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 fade-in pulse cursor-pointer';
                card.style.animationDelay = `${Math.random() * 0.3}s`;
                
                // Cor de fundo baseada no tipo primário
                const primaryType = pokemon.types[0];
                card.className += ` ${getTypeColorClass(primaryType)}`;
                
                // Conteúdo do card
                card.innerHTML = `
                    <div class="p-4">
                        <div class="flex justify-between items-start">
                            <div>
                                <span class="text-white text-opacity-70 font-bold">#${pokemon.id.toString().padStart(3, '0')}</span>
                                <h3 class="text-xl font-bold text-white capitalize">${pokemon.name}</h3>
                            </div>
                            <div class="flex gap-1">
                                ${pokemon.types.map(type => `
                                    <span class="px-2 py-1 text-xs font-semibold rounded-full text-white ${getTypeColorClass(type)} bg-opacity-30 backdrop-blur-sm">
                                        ${type.charAt(0).toUpperCase() + type.slice(1)}
                                    </span>
                                `).join('')}
                            </div>
                        </div>
                        <div class="flex justify-center mt-4">
                            <img 
                                src="${pokemon.image}" 
                                alt="${pokemon.name}" 
                                class="h-32 w-32 object-contain hover:scale-110 transition-transform duration-300"
                                loading="lazy"
                            >
                        </div>
                    </div>
                `;
                
                // Adicionar evento de clique para abrir modal
                card.addEventListener('click', () => openPokemonModal(pokemon));
                
                return card;
            }
            
            // Abrir modal com detalhes do Pokémon
            function openPokemonModal(pokemon) {
                modalContent.innerHTML = `
                    <div class="flex flex-col md:flex-row gap-6">
                        <!-- Imagem e tipos -->
                        <div class="flex-1">
                            <div class="rounded-xl p-6 ${getTypeColorClass(pokemon.types[0])} text-center">
                                <img 
                                    src="${pokemon.image}" 
                                    alt="${pokemon.name}" 
                                    class="h-48 w-48 mx-auto object-contain"
                                >
                                <h2 class="text-3xl font-bold text-white capitalize mt-4">${pokemon.name}</h2>
                                <div class="flex justify-center gap-2 mt-2">
                                    ${pokemon.types.map(type => `
                                        <span class="px-3 py-1 text-sm font-semibold rounded-full text-white ${getTypeColorClass(type)} bg-opacity-30 backdrop-blur-sm">
                                            ${type.charAt(0).toUpperCase() + type.slice(1)}
                                        </span>
                                    `).join('')}
                                </div>
                                <p class="text-white text-opacity-90 mt-2">${pokemon.description}</p>
                            </div>
                            
                            <!-- Estatísticas -->
                            <div class="mt-6">
                                <h3 class="text-xl font-semibold mb-4">Estatísticas</h3>
                                <div class="space-y-2">
                                    ${pokemon.stats.map(stat => `
                                        <div>
                                            <div class="flex justify-between mb-1">
                                                <span class="text-sm font-medium capitalize">${stat.name.replace('-', ' ')}</span>
                                                <span class="text-sm font-semibold">${stat.value}</span>
                                            </div>
                                            <div class="w-full bg-gray-200 rounded-full h-2">
                                                <div 
                                                    class="h-2 rounded-full ${getStatColorClass(stat.value)}" 
                                                    style="width: ${Math.min(100, stat.value)}%"
                                                ></div>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                        
                        <!-- Detalhes -->
                        <div class="flex-1">
                            <div class="bg-gray-100 p-6 rounded-xl">
                                <h3 class="text-xl font-semibold mb-4">Detalhes</h3>
                                
                                <div class="grid grid-cols-2 gap-4 mb-6">
                                    <div>
                                        <p class="text-gray-500">Altura</p>
                                        <p class="font-semibold">${pokemon.height} m</p>
                                    </div>
                                    <div>
                                        <p class="text-gray-500">Peso</p>
                                        <p class="font-semibold">${pokemon.weight} kg</p>
                                    </div>
                                    <div>
                                        <p class="text-gray-500">Habilidades</p>
                                        <p class="font-semibold capitalize">${pokemon.abilities.join(', ')}</p>
                                    </div>
                                    <div>
                                        <p class="text-gray-500">Número</p>
                                        <p class="font-semibold">#${pokemon.id.toString().padStart(3, '0')}</p>
                                    </div>
                                </div>
                                
                                <div>
                                    <h4 class="text-lg font-semibold mb-2">Movimentos</h4>
                                    <div class="flex flex-wrap gap-2">
                                        ${pokemon.moves.map(move => `
                                            <span class="px-3 py-1 bg-gray-200 rounded-full text-sm capitalize">
                                                ${move.replace('-', ' ')}
                                            </span>
                                        `).join('')}
                                    </div>
                                </div>
                                
                                <!-- Fraquezas (seria necessário buscar da API) -->
                                <div class="mt-6">
                                    <h4 class="text-lg font-semibold mb-2">Fraquezas</h4>
                                    <div class="flex flex-wrap gap-2">
                                        <span class="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm">Fogo</span>
                                        <span class="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">Água</span>
                                        <span class="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">Grama</span>
                                    </div>
                                    <p class="text-sm text-gray-500 mt-2">* Fraquezas são exemplos. Em uma implementação real, você precisaria buscar esses dados da API.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
                
                pokemonModal.classList.remove('hidden');
            }
            
            // Atualizar contador de Pokémon
            function updatePokemonCount() {
                pokemonCount.textContent = `Mostrando ${filteredPokemons.length} de ${totalPokemons} Pokémon(s)`;
            }
            
            // Atualizar controles de paginação
            function updatePaginationControls() {
                const totalPages = Math.ceil(filteredPokemons.length / POKEMONS_PER_PAGE);
                
                pageInfo.textContent = `Página ${currentPage} de ${totalPages}`;
                prevPage.disabled = currentPage === 1;
                nextPage.disabled = currentPage === totalPages;
                
                // Mostrar/ocultar botão "Carregar mais"
                if (currentPage < totalPages) {
                    loadMoreContainer.classList.remove('hidden');
                } else {
                    loadMoreContainer.classList.add('hidden');
                }
            }
            
            // Obter classe de cor baseada no tipo
            function getTypeColorClass(type) {
                const typeColors = {
                    grass: 'bg-grass',
                    fire: 'bg-fire',
                    water: 'bg-water',
                    bug: 'bg-bug',
                    normal: 'bg-normal',
                    poison: 'bg-poison',
                    electric: 'bg-electric',
                    ground: 'bg-ground',
                    fairy: 'bg-fairy',
                    fighting: 'bg-fighting',
                    psychic: 'bg-psychic',
                    rock: 'bg-rock',
                    ghost: 'bg-ghost',
                    ice: 'bg-ice',
                    dragon: 'bg-dragon',
                    dark: 'bg-dark',
                    steel: 'bg-steel',
                    flying: 'bg-flying'
                };
                
                return typeColors[type] || 'bg-gray-500';
            }
            
            // Obter classe de cor baseada no valor da estatística
            function getStatColorClass(value) {
                if (value >= 90) return 'bg-green-500';
                if (value >= 70) return 'bg-blue-500';
                if (value >= 50) return 'bg-yellow-500';
                if (value >= 30) return 'bg-orange-500';
                return 'bg-red-500';
            }
        });