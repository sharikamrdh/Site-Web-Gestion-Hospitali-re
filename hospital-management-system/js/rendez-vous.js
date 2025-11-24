// ============================
// Rendez-vous.js
// ============================

let patientsData = [];
let medecinsData = [];

// ============================
// Initialisation
// ============================
document.addEventListener('DOMContentLoaded', () => {
    initRendezVous();
    loadPatientsForSelect();
    loadMedecinsForSelect();
});

function initRendezVous() {
    // Bouton ajouter rendez-vous
    document.getElementById('btn-add-rdv')?.addEventListener('click', showAddRendezVousModal);
    
    // Bouton filtrer
    document.getElementById('btn-filter-rdv')?.addEventListener('click', filterRendezVous);
}

// ============================
// Charger Patients pour Select
// ============================
async function loadPatientsForSelect() {
    try {
        const response = await fetch(`${API_BASE}patients.php`);
        const data = await response.json();
        
        if (data.success) {
            patientsData = data.data;
        }
    } catch (error) {
        console.error('Erreur chargement patients:', error);
    }
}

// ============================
// Charger Médecins pour Select
// ============================
async function loadMedecinsForSelect() {
    try {
        const response = await fetch(`${API_BASE}medecins.php?actif=1`);
        const data = await response.json();
        
        if (data.success) {
            medecinsData = data.data;
        }
    } catch (error) {
        console.error('Erreur chargement médecins:', error);
    }
}

// ============================
// Chargement des Rendez-vous
// ============================
async function loadRendezVous(filters = {}) {
    try {
        let url = `${API_BASE}rendez-vous.php`;
        const params = new URLSearchParams();
        
        if (filters.date_debut) params.append('date_debut', filters.date_debut);
        if (filters.date_fin) params.append('date_fin', filters.date_fin);
        if (filters.statut) params.append('statut', filters.statut);
        
        if (params.toString()) {
            url += '?' + params.toString();
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        const tbody = document.getElementById('rdv-tbody');
        
        if (data.success && data.data.length > 0) {
            tbody.innerHTML = data.data.map(rdv => `
                <tr>
                    <td>${rdv.id_rdv}</td>
                    <td>${formatDate(rdv.date_rdv)}</td>
                    <td>${rdv.heure_rdv}</td>
                    <td>${rdv.patient_nom}</td>
                    <td>Dr. ${rdv.medecin_nom}</td>
                    <td>${rdv.motif.substring(0, 50)}${rdv.motif.length > 50 ? '...' : ''}</td>
                    <td><span class="status-badge status-${rdv.statut}">${formatStatut(rdv.statut)}</span></td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="viewRendezVous(${rdv.id_rdv})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-success" onclick="editRendezVous(${rdv.id_rdv})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteRendezVous(${rdv.id_rdv})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">Aucun rendez-vous trouvé</td></tr>';
        }
    } catch (error) {
        console.error('Erreur chargement rendez-vous:', error);
        showNotification('Erreur de chargement des rendez-vous', 'error');
    }
}

// ============================
// Filtrer Rendez-vous
// ============================
function filterRendezVous() {
    const filters = {
        date_debut: document.getElementById('filter-date-debut').value,
        date_fin: document.getElementById('filter-date-fin').value,
        statut: document.getElementById('filter-statut').value
    };
    
    loadRendezVous(filters);
}

// ============================
// Modal Ajouter Rendez-vous
// ============================
function showAddRendezVousModal() {
    const patientsOptions = patientsData.map(p => 
        `<option value="${p.id_patient}">${p.nom} ${p.prenom}</option>`
    ).join('');
    
    const medecinsOptions = medecinsData.map(m => 
        `<option value="${m.id_medecin}">Dr. ${m.nom} ${m.prenom} - ${m.specialite}</option>`
    ).join('');
    
    const content = `
        <form id="form-rdv">
            <div class="form-group">
                <label>Patient *</label>
                <select name="id_patient" required>
                    <option value="">Sélectionner un patient...</option>
                    ${patientsOptions}
                </select>
            </div>
            
            <div class="form-group">
                <label>Médecin *</label>
                <select name="id_medecin" required>
                    <option value="">Sélectionner un médecin...</option>
                    ${medecinsOptions}
                </select>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Date *</label>
                    <input type="date" name="date_rdv" min="${new Date().toISOString().split('T')[0]}" required>
                </div>
                <div class="form-group">
                    <label>Heure *</label>
                    <input type="time" name="heure_rdv" required>
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Durée (minutes)</label>
                    <input type="number" name="duree_minutes" value="30" min="15" max="240">
                </div>
                <div class="form-group">
                    <label>Statut *</label>
                    <select name="statut" required>
                        <option value="planifie">Planifié</option>
                        <option value="confirme">Confirmé</option>
                        <option value="en_cours">En cours</option>
                        <option value="realise">Réalisé</option>
                        <option value="annule">Annulé</option>
                        <option value="absent">Absent</option>
                    </select>
                </div>
            </div>
            
            <div class="form-group">
                <label>Motif *</label>
                <textarea name="motif" rows="3" required></textarea>
            </div>
            
            <div class="form-group">
                <label>Notes</label>
                <textarea name="notes" rows="2"></textarea>
            </div>
        </form>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
        <button class="btn btn-primary" onclick="saveRendezVous()">Enregistrer</button>
    `;
    
    showModal('Nouveau Rendez-vous', content, footer);
}

// ============================
// Sauvegarder Rendez-vous
// ============================
async function saveRendezVous() {
    console.log('=== DÉBUT saveRendezVous ===');
    
    const form = document.getElementById('form-rdv');
    if (!form) {
        console.error('❌ Formulaire form-rdv non trouvé !');
        showNotification('Erreur : formulaire non trouvé', 'error');
        return;
    }
    
    const formData = new FormData(form);
    
    if (!form.checkValidity()) {
        console.warn('⚠️ Formulaire invalide');
        form.reportValidity();
        return;
    }
    
    const data = Object.fromEntries(formData.entries());
    
    // Validation supplémentaire
    if (!data.id_patient || data.id_patient === '') {
        console.error('❌ Patient non sélectionné');
        showNotification('Veuillez sélectionner un patient', 'error');
        return;
    }
    
    if (!data.id_medecin || data.id_medecin === '') {
        console.error('❌ Médecin non sélectionné');
        showNotification('Veuillez sélectionner un médecin', 'error');
        return;
    }
    
    // Conversion des types
    data.id_patient = parseInt(data.id_patient);
    data.id_medecin = parseInt(data.id_medecin);
    data.duree_minutes = parseInt(data.duree_minutes) || 30;
    
    console.log('📤 MÉTHODE: POST (création)');
    console.log('📤 URL:', `${API_BASE}rendez-vous.php`);
    console.log('📤 Données à envoyer:', JSON.stringify(data, null, 2));
    
    try {
        const response = await fetch(`${API_BASE}rendez-vous.php`, {
            method: 'POST',  // ← IMPORTANT: C'est bien POST pour la création
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        console.log('📥 Status de la réponse:', response.status);
        console.log('📥 Status text:', response.statusText);
        
        const responseText = await response.text();
        console.log('📥 Réponse brute:', responseText);
        
        let result;
        try {
            result = JSON.parse(responseText);
            console.log('📥 Résultat JSON:', result);
        } catch (e) {
            console.error('❌ Erreur de parsing JSON:', e);
            console.error('Réponse non-JSON:', responseText);
            showNotification('Erreur : réponse invalide du serveur', 'error');
            return;
        }
        
        if (result.success) {
            console.log('✅ SUCCÈS - Rendez-vous créé !');
            console.log('ID du RDV:', result.id);
            showNotification('Rendez-vous créé avec succès', 'success');
            closeModal();
            loadRendezVous();
            loadRendezVousAujourdhui();
        } else {
            console.error('❌ ÉCHEC:', result.message);
            if (result.error) {
                console.error('Détails:', result.error);
            }
            showNotification(result.message || 'Erreur de création', 'error');
        }
    } catch (error) {
        console.error('❌ Exception catch:', error);
        console.error('Stack:', error.stack);
        showNotification('Erreur lors de la création du rendez-vous', 'error');
    }
    
    console.log('=== FIN saveRendezVous ===');
}

// ============================
// Voir Rendez-vous
// ============================
async function viewRendezVous(id) {
    try {
        const response = await fetch(`${API_BASE}rendez-vous.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            const rdv = data.data;
            const content = `
                <div class="rdv-details">
                    <h4>Informations du Rendez-vous</h4>
                    <p><strong>Date:</strong> ${formatDate(rdv.date_rdv)}</p>
                    <p><strong>Heure:</strong> ${rdv.heure_rdv}</p>
                    <p><strong>Durée:</strong> ${rdv.duree_minutes} minutes</p>
                    <p><strong>Statut:</strong> <span class="status-badge status-${rdv.statut}">${formatStatut(rdv.statut)}</span></p>
                    
                    <h4 class="mt-3">Patient</h4>
                    <p><strong>Nom:</strong> ${rdv.patient_nom}</p>
                    <p><strong>Téléphone:</strong> ${rdv.patient_telephone || '-'}</p>
                    
                    <h4 class="mt-3">Médecin</h4>
                    <p><strong>Nom:</strong> Dr. ${rdv.medecin_nom}</p>
                    <p><strong>Spécialité:</strong> ${rdv.specialite}</p>
                    
                    <h4 class="mt-3">Détails</h4>
                    <p><strong>Motif:</strong> ${rdv.motif}</p>
                    <p><strong>Notes:</strong> ${rdv.notes || '-'}</p>
                    
                    <p class="mt-3"><strong>Créé le:</strong> ${formatDateTime(rdv.date_creation)}</p>
                    ${rdv.date_modification ? `<p><strong>Modifié le:</strong> ${formatDateTime(rdv.date_modification)}</p>` : ''}
                </div>
            `;
            
            showModal('Détails du Rendez-vous', content);
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la récupération du rendez-vous', 'error');
    }
}

// ============================
// Modifier Rendez-vous
// ============================
async function editRendezVous(id) {
    try {
        const response = await fetch(`${API_BASE}rendez-vous.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            const rdv = data.data;
            
            const patientsOptions = patientsData.map(p => 
                `<option value="${p.id_patient}" ${p.id_patient == rdv.id_patient ? 'selected' : ''}>
                    ${p.nom} ${p.prenom}
                </option>`
            ).join('');
            
            const medecinsOptions = medecinsData.map(m => 
                `<option value="${m.id_medecin}" ${m.id_medecin == rdv.id_medecin ? 'selected' : ''}>
                    Dr. ${m.nom} ${m.prenom} - ${m.specialite}
                </option>`
            ).join('');
            
            const content = `
                <form id="form-rdv-edit">
                    <input type="hidden" name="id_rdv" value="${rdv.id_rdv}">
                    
                    <div class="form-group">
                        <label>Patient *</label>
                        <select name="id_patient" required>
                            ${patientsOptions}
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label>Médecin *</label>
                        <select name="id_medecin" required>
                            ${medecinsOptions}
                        </select>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Date *</label>
                            <input type="date" name="date_rdv" value="${rdv.date_rdv}" required>
                        </div>
                        <div class="form-group">
                            <label>Heure *</label>
                            <input type="time" name="heure_rdv" value="${rdv.heure_rdv}" required>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Durée (minutes)</label>
                            <input type="number" name="duree_minutes" value="${rdv.duree_minutes}" min="15" max="240">
                        </div>
                        <div class="form-group">
                            <label>Statut *</label>
                            <select name="statut" required>
                                <option value="planifie" ${rdv.statut === 'planifie' ? 'selected' : ''}>Planifié</option>
                                <option value="confirme" ${rdv.statut === 'confirme' ? 'selected' : ''}>Confirmé</option>
                                <option value="en_cours" ${rdv.statut === 'en_cours' ? 'selected' : ''}>En cours</option>
                                <option value="realise" ${rdv.statut === 'realise' ? 'selected' : ''}>Réalisé</option>
                                <option value="annule" ${rdv.statut === 'annule' ? 'selected' : ''}>Annulé</option>
                                <option value="absent" ${rdv.statut === 'absent' ? 'selected' : ''}>Absent</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Motif *</label>
                        <textarea name="motif" rows="3" required>${rdv.motif}</textarea>
                    </div>
                    
                    <div class="form-group">
                        <label>Notes</label>
                        <textarea name="notes" rows="2">${rdv.notes || ''}</textarea>
                    </div>
                </form>
            `;
            
            const footer = `
                <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button class="btn btn-primary" onclick="updateRendezVous()">Mettre à jour</button>
            `;
            
            showModal('Modifier Rendez-vous', content, footer);
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la récupération du rendez-vous', 'error');
    }
}

// ============================
// Mettre à jour Rendez-vous
// ============================
async function updateRendezVous() {
    const form = document.getElementById('form-rdv-edit');
    const formData = new FormData(form);
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const data = Object.fromEntries(formData.entries());
    
    try {
        const response = await fetch(`${API_BASE}rendez-vous.php`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Rendez-vous mis à jour avec succès', 'success');
            closeModal();
            loadRendezVous();
            loadRendezVousAujourdhui();
        } else {
            showNotification(result.message || 'Erreur de mise à jour', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la mise à jour du rendez-vous', 'error');
    }
}

// ============================
// Supprimer Rendez-vous
// ============================
async function deleteRendezVous(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce rendez-vous ?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}rendez-vous.php?id=${id}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showNotification('Rendez-vous supprimé avec succès', 'success');
            loadRendezVous();
            loadRendezVousAujourdhui();
        } else {
            showNotification(data.message || 'Erreur de suppression', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur de suppression', 'error');
    }
}