const carnet = document.querySelector('#carnet');
const statut = document.querySelector('#statut');
const historyStatus = document.querySelector('#historique-statut');
const comparison = document.querySelector('#comparaison');
const reference = document.querySelector('#essai-reference');
const current = document.querySelector('#essai-comparer');
const exportButton = document.querySelector('#export-essais');
const importButton = document.querySelector('#import-essais');
const importFile = document.querySelector('#fichier-essais');
const backupStatus = document.querySelector('#sauvegarde-statut');
const storageKey = 'colzotto-carnet-v3';
const legacyKey = 'colzotto-carnet-v2';
const fields = ['duree', 'bouillon', 'notes'];
const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
const numberFormat = new Intl.NumberFormat('fr-FR');
const deltaFormat = new Intl.NumberFormat('fr-FR', { signDisplay: 'exceptZero' });
let essais = [];

function lireEssais() {
  const saved = localStorage.getItem(storageKey);
  if (saved !== null) {
    const entries = JSON.parse(saved);
    if (!Array.isArray(entries) || entries.some((essai) =>
      !essai || fields.some((field) => typeof essai[field] !== 'string')
    )) throw new TypeError('Historique invalide');
    return entries;
  }
  const ancienEssai = JSON.parse(localStorage.getItem(legacyKey) ?? 'null');
  if (!ancienEssai || !fields.some((field) => typeof ancienEssai[field] === 'string' && ancienEssai[field].trim())) return [];
  const mesures = Object.fromEntries(fields.map((field) => [field, typeof ancienEssai[field] === 'string' ? ancienEssai[field] : '']));
  return [{ ...mesures, date: null }];
}

function libelleEssai(essai, index) {
  const date = essai.date ? new Date(essai.date) : null;
  const moment = date && Number.isFinite(date.getTime()) ? dateFormat.format(date) : 'date inconnue';
  return 'Essai ' + (essais.length - index) + ' · ' + moment;
}

function afficherEssai(panel, essai) {
  panel.querySelector('[data-duree]').textContent = essai.duree ? numberFormat.format(Number(essai.duree)) + ' min' : 'Non renseigné';
  panel.querySelector('[data-bouillon]').textContent = essai.bouillon ? numberFormat.format(Number(essai.bouillon)) + ' ml' : 'Non renseigné';
  panel.querySelector('[data-notes]').textContent = essai.notes || 'Aucune note.';
}

function afficherComparaison() {
  const premier = essais[reference.value];
  const second = essais[current.value];
  const referenceCard = document.querySelector('#fiche-reference');
  const currentCard = document.querySelector('#fiche-comparer');
  const difference = document.querySelector('#ecart');
  afficherEssai(referenceCard, premier);
  currentCard.hidden = !second;
  if (second) afficherEssai(currentCard, second);
  difference.hidden = !second;
  if (!second) return;
  if (reference.value === current.value) {
    difference.textContent = 'Choisis deux essais différents pour voir les écarts.';
    return;
  }
  const ecarts = [
    ['duree', 'min de cuisson'],
    ['bouillon', 'ml de bouillon'],
  ].filter(([field]) => premier[field] && second[field])
    .map(([field, unit]) => deltaFormat.format(Number(second[field]) - Number(premier[field])) + ' ' + unit);
  difference.textContent = ecarts.length
    ? 'Écart par rapport à l’essai de référence : ' + ecarts.join(' · ')
    : 'Il manque une mesure commune pour calculer un écart. Tu peux comparer les notes ci-dessus.';
}

function actualiserHistorique() {
  comparison.hidden = essais.length === 0;
  exportButton.disabled = essais.length === 0;
  if (essais.length === 0) {
    historyStatus.textContent = 'Ton premier essai apparaîtra ici après l’enregistrement.';
    return;
  }
  historyStatus.textContent = essais.length === 1
    ? 'Enregistre un deuxième essai pour comparer les mesures.'
    : 'Choisis les deux essais à comparer.';
  const creerOptions = () => essais.map((essai, index) => new Option(libelleEssai(essai, index), index));
  reference.replaceChildren(...creerOptions());
  current.replaceChildren(...(essais.length > 1 ? creerOptions() : []));
  reference.value = essais.length > 1 ? '1' : '0';
  afficherComparaison();
}

function chargerHistorique() {
  try {
    essais = lireEssais();
    actualiserHistorique();
  } catch {
    historyStatus.textContent = 'L’historique enregistré dans ce navigateur est inaccessible.';
  }
}

reference.addEventListener('change', afficherComparaison);
current.addEventListener('change', afficherComparaison);
window.addEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === legacyKey || event.key === null) chargerHistorique();
});

carnet.addEventListener('submit', (event) => {
  event.preventDefault();
  const mesures = Object.fromEntries(fields.map((field) => [field, carnet.elements[field].value.trim()]));
  if (!Object.values(mesures).some(Boolean)) {
    statut.textContent = 'Ajoute au moins un repère de cuisson avant d’enregistrer.';
    return;
  }
  try {
    const saves = [{ ...mesures, date: new Date().toISOString() }, ...lireEssais()];
    localStorage.setItem(storageKey, JSON.stringify(saves));
    essais = saves;
  } catch {
    statut.textContent = 'L’essai n’a pas pu être enregistré. Tes notes restent dans le formulaire.';
    return;
  }
  carnet.reset();
  actualiserHistorique();
  statut.textContent = 'Ton essai a été ajouté à l’historique.';
});


function exporterEssais() {
  const fichier = new Blob(
    [JSON.stringify({ format: 'colzotto-carnet', version: 1, essais }, null, 2)],
    { type: 'application/json' }
  );
  const url = URL.createObjectURL(fichier);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = 'colzotto-essais.json';
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  backupStatus.textContent = 'Le téléchargement de la sauvegarde a été lancé.';
}

function essaiValide(essai) {
  if (!essai || !fields.every((field) => typeof essai[field] === 'string')) return false;
  const dateValide = essai.date === null || (typeof essai.date === 'string' && Number.isFinite(Date.parse(essai.date)));
  return dateValide && fields.some((field) => essai[field].trim()) && essai.notes.length <= 800 &&
    mesureValide(essai.duree, 1, 300) && mesureValide(essai.bouillon, 0, 20000);
}

function mesureValide(valeur, minimum, maximum) {
  if (valeur === '') return true;
  const nombre = Number(valeur);
  return valeur.trim() !== '' && Number.isInteger(nombre) && nombre >= minimum && nombre <= maximum;
}

async function importerEssais(fichier) {
  if (fichier.size > 10 * 1024 * 1024) {
    backupStatus.textContent = 'Le fichier est trop volumineux (10 Mo maximum).';
    return;
  }
  let source;
  try {
    source = JSON.parse(await fichier.text());
    if (source?.format !== 'colzotto-carnet' || source.version !== 1 ||
        !Array.isArray(source.essais) || !source.essais.every(essaiValide)) throw new TypeError();
  } catch {
    backupStatus.textContent = 'Ce fichier n’est pas une sauvegarde Colzotto valide.';
    return;
  }
  let ajoutes;
  try {
    const historique = lireEssais();
    const identite = (essai) => JSON.stringify([essai.date, ...fields.map((field) => essai[field])]);
    const connus = new Set(historique.map(identite));
    ajoutes = source.essais.filter((essai) => {
      const cle = identite(essai);
      if (connus.has(cle)) return false;
      connus.add(cle);
      return true;
    }).map(({ date, duree, bouillon, notes }) => ({ date, duree, bouillon, notes }));
    if (ajoutes.length === 0) {
      backupStatus.textContent = 'Le fichier ne contient aucun nouvel essai.';
      return;
    }
    const ordre = (essai) => essai.date ? Date.parse(essai.date) : -Infinity;
    const fusion = historique.concat(ajoutes).sort((a, b) => ordre(b) - ordre(a));
    localStorage.setItem(storageKey, JSON.stringify(fusion));
    essais = fusion;
  } catch {
    backupStatus.textContent = 'L’import a échoué. Les essais déjà enregistrés sont conservés.';
    return;
  }
  actualiserHistorique();
  backupStatus.textContent = ajoutes.length === 1 ? '1 essai importé.' : ajoutes.length + ' essais importés.';
}

exportButton.addEventListener('click', exporterEssais);
importButton.addEventListener('click', () => importFile.click());
importFile.addEventListener('change', async () => {
  const fichier = importFile.files[0];
  importFile.value = '';
  if (!fichier) return;
  importButton.disabled = true;
  try {
    await importerEssais(fichier);
  } finally {
    importButton.disabled = false;
  }
});

chargerHistorique();
importButton.disabled = false;
carnet.querySelector('button').disabled = false;
