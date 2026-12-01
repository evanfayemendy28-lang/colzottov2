const carnet = document.querySelector('#carnet');
const statut = document.querySelector('#statut');
const storageKey = 'colzotto-carnet-v2';
const fields = ['duree', 'bouillon', 'notes'];

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (saved && typeof saved === 'object') {
    for (const field of fields) {
      if (typeof saved[field] === 'string') carnet.elements[field].value = saved[field];
    }
    statut.textContent = 'Ton dernier essai a été chargé.';
  }
} catch {
  statut.textContent = 'Aucun essai enregistré n’a pu être chargé.';
}

carnet.addEventListener('submit', (event) => {
  event.preventDefault();
  const notes = Object.fromEntries(fields.map((field) => [field, carnet.elements[field].value.trim()]));
  if (!Object.values(notes).some(Boolean)) {
    statut.textContent = 'Ajoute au moins un repère de cuisson avant d’enregistrer.';
    return;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(notes));
    statut.textContent = 'Ton essai a été enregistré dans ce navigateur.';
  } catch {
    statut.textContent = 'Ce navigateur ne permet pas de conserver l’essai.';
  }
});

carnet.querySelector('button').disabled = false;
