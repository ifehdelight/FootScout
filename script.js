const API_URL = 'https://www.thesportsdb.com/api/v1/json/123/searchplayers.php';

const elements = {
  form: document.querySelector('#searchForm'),
  input: document.querySelector('#searchInput'),
  searchButton: document.querySelector('#searchBtn'),
  results: document.querySelector('#results'),
  status: document.querySelector('#status'),
  sectionTitle: document.querySelector('#sectionTitle'),
  clearButton: document.querySelector('#clearSearchBtn'),
  favoritesButton: document.querySelector('#favoritesBtn'),
  favoriteCount: document.querySelector('#favoriteCount'),
  dialog: document.querySelector('#playerDialog'),
  dialogContent: document.querySelector('#dialogContent'),
  closeDialog: document.querySelector('#closeDialogBtn')
};

const popularQueries = ['Lionel Messi', 'Cristiano Ronaldo', 'Kylian Mbappé', 'Lamine Yamal', 'Jude Bellingham', 'Victor Osimhen', 'Nico Paz', 'Harry Kane', 'Reece James'];
let favorites = loadFavorites();
let lastPlayers = [];
let searchTimer;

function loadFavorites() {
  try {
    return JSON.parse(localStorage.getItem('footscout-favorites') || '[]');
  } catch {
    return [];
  }
}

function saveFavorites() {
  localStorage.setItem('footscout-favorites', JSON.stringify(favorites));
  updateFavoriteCount();
}

function updateFavoriteCount() {
  elements.favoriteCount.textContent = String(favorites.length);
}

function playerPhoto(player) {
  return player.strThumb || player.strCutout || 'https://placehold.co/400x520/131722/8892a0?text=No+Photo';
}

function escapeHTML(value = '') {
  return String(value).replace(/[&<>'"]/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[character]);
}

function setStatus(message = '', type = '') {
  elements.status.textContent = message;
  elements.status.className = `status${type ? ` ${type}` : ''}`;
}

function createPlayerCard(player) {
  const card = document.createElement('article');
  const isFavorite = favorites.some(favorite => favorite.idPlayer === player.idPlayer);
  card.className = 'player-card';
  card.innerHTML = `
    <button class="player-card-main" type="button" data-player-id="${escapeHTML(player.idPlayer)}" aria-label="View ${escapeHTML(player.strPlayer)} details">
      <img src="${escapeHTML(playerPhoto(player))}" alt="${escapeHTML(player.strPlayer)}" loading="lazy">
      <div class="player-meta">
        <h3>${escapeHTML(player.strPlayer)}</h3>
        <p>${escapeHTML(player.strTeam || 'No club')}</p>
      </div>
    </button>
    <button class="favorite-button${isFavorite ? ' active' : ''}" type="button" data-favorite-id="${escapeHTML(player.idPlayer)}" aria-label="${isFavorite ? 'Remove' : 'Add'} ${escapeHTML(player.strPlayer)} ${isFavorite ? 'from' : 'to'} favorites" aria-pressed="${isFavorite}">
      <span aria-hidden="true">★</span>
    </button>`;
  return card;
}

function renderPlayers(players) {
  elements.results.replaceChildren();
  const soccerPlayers = players.filter(player => player.strSport === 'Soccer' || !player.strSport);

  if (!soccerPlayers.length) {
    setStatus('No players found. Try another name.', 'empty');
    return;
  }

  setStatus(`${soccerPlayers.length} player${soccerPlayers.length === 1 ? '' : 's'} found`, 'success');
  soccerPlayers.forEach(player => elements.results.append(createPlayerCard(player)));
}

async function searchPlayer(query) {
  const normalizedQuery = query.trim();
  if (normalizedQuery.length < 2) {
    setStatus('Enter at least 2 characters.', 'empty');
    return;
  }

  elements.searchButton.disabled = true;
  elements.clearButton.hidden = false;
  elements.sectionTitle.textContent = 'Search results';
  setStatus('Searching...', 'loading');
  elements.results.replaceChildren();

  try {
    const response = await fetch(`${API_URL}?p=${encodeURIComponent(normalizedQuery)}`);
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
    const data = await response.json();
    lastPlayers = data.player || [];
    renderPlayers(lastPlayers);
  } catch (error) {
    console.error(error);
    setStatus('Could not connect to TheSportsDB. Check your internet connection.', 'error');
  } finally {
    elements.searchButton.disabled = false;
  }
}

async function loadPopularPlayers() {
  setStatus('Loading popular players...', 'loading');
  try {
    const uniquePlayers = [];
    for (const query of popularQueries) {
      const response = await fetch(`${API_URL}?p=${encodeURIComponent(query)}`);
      if (!response.ok) continue;
      const data = await response.json();
      const exactMatch = (data.player || []).find(player =>
        player.strPlayer?.toLowerCase() === query.toLowerCase() &&
        (player.strSport === 'Soccer' || !player.strSport)
      );
      if (exactMatch) uniquePlayers.push(exactMatch);
    }
    lastPlayers = uniquePlayers;
    elements.results.replaceChildren();
    if (uniquePlayers.length) {
      setStatus('Popular players', 'success');
      uniquePlayers.forEach(player => elements.results.append(createPlayerCard(player)));
    } else {
      setStatus('Popular players are unavailable.', 'empty');
    }
  } catch (error) {
    console.error(error);
    setStatus('Could not load popular players.', 'error');
  }
}

function showPlayerDetails(player) {
  const isFavorite = favorites.some(favorite => favorite.idPlayer === player.idPlayer);
  elements.dialogContent.innerHTML = `
    <img class="dialog-photo" src="${escapeHTML(playerPhoto(player))}" alt="${escapeHTML(player.strPlayer)}">
    <div class="dialog-details">
      <p class="eyebrow">Player profile</p>
      <h2>${escapeHTML(player.strPlayer)}</h2>
      <dl>
        <div><dt>Club</dt><dd>${escapeHTML(player.strTeam || 'Not available')}</dd></div>
        <div><dt>Position</dt><dd>${escapeHTML(player.strPosition || 'Not available')}</dd></div>
        <div><dt>Nationality</dt><dd>${escapeHTML(player.strNationality || 'Not available')}</dd></div>
        <div><dt>Born</dt><dd>${escapeHTML(player.dateBorn || 'Not available')}</dd></div>
      </dl>
      ${player.strDescriptionEN ? `<p class="description">${escapeHTML(player.strDescriptionEN).slice(0, 420)}${player.strDescriptionEN.length > 420 ? '...' : ''}</p>` : ''}
      <button id="dialogFavorite" class="dialog-favorite${isFavorite ? ' active' : ''}" type="button" data-favorite-id="${escapeHTML(player.idPlayer)}">
        ${isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      </button>
    </div>`;
  elements.dialog.showModal();
}

function toggleFavorite(player) {
  const existingIndex = favorites.findIndex(favorite => favorite.idPlayer === player.idPlayer);
  if (existingIndex >= 0) {
    favorites.splice(existingIndex, 1);
  } else {
    favorites.push(player);
  }
  saveFavorites();

  const cardButton = elements.results.querySelector(`[data-favorite-id="${CSS.escape(player.idPlayer)}"]`);
  if (cardButton) {
    const active = favorites.some(favorite => favorite.idPlayer === player.idPlayer);
    cardButton.classList.toggle('active', active);
    cardButton.setAttribute('aria-pressed', String(active));
  }

  if (elements.dialog.open) showPlayerDetails(player);
}

function showFavorites() {
  elements.sectionTitle.textContent = 'Favorite players';
  elements.clearButton.hidden = false;
  elements.results.replaceChildren();
  elements.favoritesButton.setAttribute('aria-pressed', 'true');

  if (!favorites.length) {
    setStatus('No favorite players yet.', 'empty');
    return;
  }

  setStatus(`${favorites.length} favorite${favorites.length === 1 ? '' : 's'}`, 'success');
  favorites.forEach(player => elements.results.append(createPlayerCard(player)));
}

function resetView() {
  elements.input.value = '';
  elements.sectionTitle.textContent = 'Popular searches';
  elements.clearButton.hidden = true;
  elements.favoritesButton.setAttribute('aria-pressed', 'false');
  loadPopularPlayers();
}

elements.form.addEventListener('submit', event => {
  event.preventEvent?.();
  event.preventDefault();
  clearTimeout(searchTimer);
  searchPlayer(elements.input.value);
});

elements.input.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const query = elements.input.value.trim();
  if (query.length >= 2) {
    searchTimer = setTimeout(() => searchPlayer(query), 350);
  }
});

elements.results.addEventListener('click', event => {
  const favoriteButton = event.target.closest('[data-favorite-id]');
  if (favoriteButton) {
    const player = [...favorites, ...lastPlayers].find(item => item.idPlayer === favoriteButton.dataset.favoriteId);
    if (player) toggleFavorite(player);
    return;
  }

  const detailsButton = event.target.closest('[data-player-id]');
  if (detailsButton) {
    const player = [...favorites, ...lastPlayers].find(item => item.idPlayer === detailsButton.dataset.playerId);
    if (player) showPlayerDetails(player);
  }
});

elements.dialogContent.addEventListener('click', event => {
  const button = event.target.closest('[data-favorite-id]');
  if (!button) return;
  const player = [...favorites, ...lastPlayers].find(item => item.idPlayer === button.dataset.favoriteId);
  if (player) toggleFavorite(player);
});

elements.closeDialog.addEventListener('click', () => elements.dialog.close());
elements.dialog.addEventListener('click', event => {
  if (event.target === elements.dialog) elements.dialog.close();
});
elements.favoritesButton.addEventListener('click', showFavorites);
elements.clearButton.addEventListener('click', resetView);

document.querySelector('.brand').addEventListener('click', event => {
  event.preventDefault();
  resetView();
});

updateFavoriteCount();
loadPopularPlayers();
