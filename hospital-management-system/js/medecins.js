// ============================
// Medecins.js
// ============================

let specialitesData = [];

// ============================
// Initialisation
// ============================
document.addEventListener('DOMContentLoaded', () => {
    initMedecins();
    loadSpecialites();
});

function initMedecins() {
    // Bouton ajouter médecin
    document.getElementById('btn-add-medecin')?.addEventListener('click', showAddMedecinModal);
    
    // Recherche
    let searchTimeout;
    document.getElementById('search-medecins')?.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            loadMedecins(e.target.value);
        }, 500);
    });
}

// ============================
// Charger Spécialités
// ============================
async function loadSpecialites() {
    try {
        const response = await fetch(`${API_BASE}medecins.php?specialites=1`);
        const data = await response.json();
        
        if (data.success) {
            specialitesData = data.data;
        }
    } catch (error) {
        console.error('Erreur chargement spécialités:', error);
    }
}

// ============================
// Chargement des Médecins
// ============================
async function loadMedecins(search = '') {
    try {
        const url = search 
            ? `${API_BASE}medecins.php?search=${encodeURIComponent(search)}`
            : `${API_BASE}medecins.php`;
            
        const response = await fetch(url);
        const data = await response.json();
        
        const tbody = document.getElementById('medecins-tbody');
        
        if (data.success && data.data.length > 0) {
            tbody.innerHTML = data.data.map(medecin => `
                <tr>
                    <td>${medecin.id_medecin}</td>
                    <td>${medecin.nom}</td>
                    <td>${medecin.prenom}</td>
                    <td>${medecin.specialite}</td>
                    <td>${medecin.telephone || '-'}</td>
                    <td>${medecin.email || '-'}</td>
                    <td>
                        <span class="status-badge ${medecin.actif == 1 ? 'status-actif' : 'status-inactif'}">
                            ${medecin.actif == 1 ? 'Actif' : 'Inactif'}
                        </span>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="viewMedecin(${medecin.id_medecin})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-success" onclick="editMedecin(${medecin.id_medecin})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteMedecin(${medecin.id_medecin})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">Aucun médecin trouvé</td></tr>';
        }
    } catch (error) {
        console.error('Erreur chargement médecins:', error);
        showNotification('Erreur de chargement des médecins', 'error');
    }
}

// ============================
// Modal Ajouter Médecin
// ============================
function showAddMedecinModal() {
    const specialitesOptions = specialitesData.map(s => 
        `<option value="${s.id_specialite}">${s.libelle}</option>`
    ).join('');
    
    const content = `
        <form id="form-medecin">
            <div class="form-row">
                <div class="form-group">
                    <label>Nom *</label>
                    <input type="text" name="nom" required>
                </div>
                <div class="form-group">
                    <label>Prénom *</label>
                    <input type="text" name="prenom" required>
                </div>
            </div>
            
            <div class="form-group">
                <label>Spécialité *</label>
                <select name="id_specialite" required>
                    <option value="">Sélectionner une spécialité...</option>
                    ${specialitesOptions}
                </select>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Téléphone</label>
                    <input type="tel" name="telephone">
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" name="email">
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Date d'Embauche</label>
                    <input type="date" name="date_embauche" value="${new Date().toISOString().split('T')[0]}">
                </div>
                <div class="form-group">
                    <label>Statut *</label>
                    <select name="actif" required>
                        <option value="1">Actif</option>
                        <option value="0">Inactif</option>
                    </select>
                </div>
            </div>
        </form>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
        <button class="btn btn-primary" onclick="saveMedecin()">Enregistrer</button>
    `;
    
    showModal('Nouveau Médecin', content, footer);
}

// ============================
// Sauvegarder Médecin
// ============================
async function saveMedecin() {
    const form = document.getElementById('form-medecin');
    const formData = new FormData(form);
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const data = Object.fromEntries(formData.entries());
    
    try {
        const response = await fetch(`${API_BASE}medecins.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Médecin créé avec succès', 'success');
            closeModal();
            loadMedecins();
            updateTotalMedecins();
        } else {
            showNotification(result.message || 'Erreur de création', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la création du médecin', 'error');
    }
}

// ============================
// Voir Médecin
// ============================
async function viewMedecin(id) {
    try {
        const response = await fetch(`${API_BASE}medecins.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            const medecin = data.data;
            const content = `
                <div class="medecin-details">
                    <h4>Informations Personnelles</h4>
                    <p><strong>Nom complet:</strong> Dr. ${medecin.nom} ${medecin.prenom}</p>
                    <p><strong>Spécialité:</strong> ${medecin.specialite}</p>
                    <p><strong>Statut:</strong> 
                        <span class="status-badge ${medecin.actif == 1 ? 'status-actif' : 'status-inactif'}">
                            ${medecin.actif == 1 ? 'Actif' : 'Inactif'}
                        </span>
                    </p>
                    
                    <h4 class="mt-3">Contact</h4>
                    <p><strong>Téléphone:</strong> ${medecin.telephone || '-'}</p>
                    <p><strong>Email:</strong> ${medecin.email || '-'}</p>
                    
                    <h4 class="mt-3">Informations Administratives</h4>
                    <p><strong>Date d'embauche:</strong> ${formatDate(medecin.date_embauche)}</p>
                    <p><strong>Date de création du profil:</strong> ${formatDateTime(medecin.date_creation)}</p>
                </div>
            `;
            
            showModal('Détails du Médecin', content);
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la récupération du médecin', 'error');
    }
}

// ============================
// Modifier Médecin
// ============================
async function editMedecin(id) {
    try {
        const response = await fetch(`${API_BASE}medecins.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            const medecin = data.data;
            
            const specialitesOptions = specialitesData.map(s => 
                `<option value="${s.id_specialite}" ${s.id_specialite == medecin.id_specialite ? 'selected' : ''}>
                    ${s.libelle}
                </option>`
            ).join('');
            
            const content = `
                <form id="form-medecin-edit">
                    <input type="hidden" name="id_medecin" value="${medecin.id_medecin}">
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Nom *</label>
                            <input type="text" name="nom" value="${medecin.nom}" required>
                        </div>
                        <div class="form-group">
                            <label>Prénom *</label>
                            <input type="text" name="prenom" value="${medecin.prenom}" required>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Spécialité *</label>
                        <select name="id_specialite" required>
                            ${specialitesOptions}
                        </select>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Téléphone</label>
                            <input type="tel" name="telephone" value="${medecin.telephone || ''}">
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <input type="email" name="email" value="${medecin.email || ''}">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Date d'Embauche</label>
                            <input type="date" name="date_embauche" value="${medecin.date_embauche}">
                        </div>
                        <div class="form-group">
                            <label>Statut *</label>
                            <select name="actif" required>
                                <option value="1" ${medecin.actif == 1 ? 'selected' : ''}>Actif</option>
                                <option value="0" ${medecin.actif == 0 ? 'selected' : ''}>Inactif</option>
                            </select>
                        </div>
                    </div>
                </form>
            `;
            
            const footer = `
                <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button class="btn btn-primary" onclick="updateMedecin()">Mettre à jour</button>
            `;
            
            showModal('Modifier Médecin', content, footer);
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la récupération du médecin', 'error');
    }
}

// ============================
// Mettre à jour Médecin
// ============================
async function updateMedecin() {
    const form = document.getElementById('form-medecin-edit');
    const formData = new FormData(form);
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const data = Object.fromEntries(formData.entries());
    
    try {
        const response = await fetch(`${API_BASE}medecins.php`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Médecin mis à jour avec succès', 'success');
            closeModal();
            loadMedecins();
        } else {
            showNotification(result.message || 'Erreur de mise à jour', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la mise à jour du médecin', 'error');
    }
}

// ============================
// Supprimer Médecin
// ============================
async function deleteMedecin(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce médecin ? Attention, cela peut affecter les rendez-vous associés.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}medecins.php?id=${id}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showNotification('Médecin supprimé avec succès', 'success');
            loadMedecins();
            updateTotalMedecins();
        } else {
            showNotification(data.message || 'Erreur de suppression', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur de suppression', 'error');
    }
}