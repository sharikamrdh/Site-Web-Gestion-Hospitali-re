/**
 * Gestion des Consultations
 * Fichier JS pour l'interface de gestion des consultations médicales
 */

// Variables globales
let consultationsData = [];
let patientsData = [];
let medecinsData = [];
let rendezVousData = [];

// ============================
// Initialisation
// ============================
document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ consultations.js chargé');
    
    if (document.getElementById('consultations-container')) {
        initConsultations();
    }
    
    // Ajouter l'événement au bouton directement (méthode de secours)
    setTimeout(function() {
        const btn = document.getElementById('btn-add-consultation');
        if (btn) {
            console.log('✅ Bouton consultation trouvé, ajout événement direct');
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('🖱️ Clic sur bouton consultation détecté !');
                showAddConsultationModal();
            });
        } else {
            console.log('ℹ️ Bouton consultation non trouvé (section pas encore affichée)');
        }
    }, 500);
});

// Rendre la fonction globale pour qu'elle soit accessible partout
window.showAddConsultationModal = showAddConsultationModal;

async function initConsultations() {
    await Promise.all([
        loadConsultations(),
        loadPatientsForConsultations(),
        loadMedecinsForConsultations(),
        loadRendezVousForConsultations()
    ]);
}

// ============================
// Charger les données
// ============================
async function loadConsultations(filters = {}) {
    try {
        let url = `${API_BASE}consultations.php`;
        const params = new URLSearchParams(filters);
        if (params.toString()) {
            url += '?' + params.toString();
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            consultationsData = data.data || [];
            displayConsultations(consultationsData);
        } else {
            showNotification(data.message || 'Erreur de chargement', 'error');
        }
    } catch (error) {
        console.error('Erreur chargement consultations:', error);
        showNotification('Erreur de chargement des consultations', 'error');
    }
}

async function loadPatientsForConsultations() {
    try {
        const response = await fetch(`${API_BASE}patients.php`);
        const data = await response.json();
        if (data.success) {
            patientsData = data.data || [];
        }
    } catch (error) {
        console.error('Erreur chargement patients:', error);
    }
}

async function loadMedecinsForConsultations() {
    try {
        const response = await fetch(`${API_BASE}medecins.php`);
        const data = await response.json();
        if (data.success) {
            medecinsData = data.data || [];
        }
    } catch (error) {
        console.error('Erreur chargement médecins:', error);
    }
}

async function loadRendezVousForConsultations() {
    try {
        const response = await fetch(`${API_BASE}rendez-vous.php?statut=realise`);
        const data = await response.json();
        if (data.success) {
            rendezVousData = data.data || [];
        }
    } catch (error) {
        console.error('Erreur chargement rendez-vous:', error);
    }
}

// ============================
// Afficher les consultations
// ============================
function displayConsultations(consultations) {
    const tbody = document.getElementById('consultations-tbody');
    
    if (!tbody) return;
    
    if (consultations && consultations.length > 0) {
        tbody.innerHTML = consultations.map(c => `
            <tr>
                <td>#${c.id_consultation}</td>
                <td>${c.patient_nom || 'N/A'}</td>
                <td>Dr. ${c.medecin_nom || 'N/A'}</td>
                <td>${formatDate(c.date_consultation)}</td>
                <td><span class="badge badge-info">${c.diagnostic || 'En attente'}</span></td>
                <td>
                    <button class="btn btn-sm btn-info" onclick="viewConsultation(${c.id_consultation})" title="Voir">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-success" onclick="editConsultation(${c.id_consultation})" title="Modifier">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteConsultation(${c.id_consultation})" title="Supprimer">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    } else {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Aucune consultation trouvée</td></tr>';
    }
}

// ============================
// Modal Ajouter Consultation
// ============================
function showAddConsultationModal() {
    const patientsOptions = patientsData.map(p => 
        `<option value="${p.id_patient}">${p.nom} ${p.prenom}</option>`
    ).join('');
    
    const medecinsOptions = medecinsData.map(m => 
        `<option value="${m.id_medecin}">Dr. ${m.nom} ${m.prenom} - ${m.specialite}</option>`
    ).join('');
    
    const rdvOptions = rendezVousData.map(r => 
        `<option value="${r.id_rdv}">${r.patient_nom} - ${formatDate(r.date_rdv)} ${r.heure_rdv}</option>`
    ).join('');
    
    const content = `
        <form id="form-consultation">
            <div class="form-group">
                <label>Patient *</label>
                <select name="id_patient" required onchange="filterRendezVousByPatient(this.value)">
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
            
            <div class="form-group">
                <label>Rendez-vous (optionnel)</label>
                <select name="id_rdv" id="rdv-select">
                    <option value="">Consultation sans RDV préalable</option>
                    ${rdvOptions}
                </select>
            </div>
            
            <div class="form-group">
                <label>Date de consultation *</label>
                <input type="date" name="date_consultation" value="${new Date().toISOString().split('T')[0]}" required>
            </div>
            
            <div class="form-group">
                <label>Symptômes</label>
                <textarea name="symptomes" rows="3" placeholder="Décrire les symptômes du patient..."></textarea>
            </div>
            
            <div class="form-group">
                <label>Diagnostic</label>
                <textarea name="diagnostic" rows="3" placeholder="Diagnostic médical..."></textarea>
            </div>
            
            <div class="form-group">
                <label>Prescription</label>
                <textarea name="prescription" rows="3" placeholder="Médicaments prescrits..."></textarea>
            </div>
            
            <div class="form-group">
                <label>Examens demandés</label>
                <textarea name="examens_demandes" rows="2" placeholder="Analyses, radiographies, etc."></textarea>
            </div>
            
            <h4>Données vitales</h4>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Poids (kg)</label>
                    <input type="number" name="poids_kg" min="0" max="500" step="0.1" placeholder="Ex: 70.5">
                </div>
                <div class="form-group">
                    <label>Taille (cm)</label>
                    <input type="number" name="taille_cm" min="0" max="300" step="0.1" placeholder="Ex: 175">
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Tension artérielle</label>
                    <input type="text" name="tension_arterielle" placeholder="Ex: 120/80">
                </div>
                <div class="form-group">
                    <label>Température (°C)</label>
                    <input type="number" name="temperature_celsius" min="30" max="45" step="0.1" placeholder="Ex: 37.2">
                </div>
            </div>
            
            <div class="form-group">
                <label>Observations</label>
                <textarea name="observations" rows="2" placeholder="Autres observations..."></textarea>
            </div>
        </form>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
        <button class="btn btn-primary" onclick="saveConsultation()">Enregistrer</button>
    `;
    
    showModal('Nouvelle Consultation', content, footer);
}

// ============================
// Filtrer RDV par patient
// ============================
function filterRendezVousByPatient(idPatient) {
    const rdvSelect = document.getElementById('rdv-select');
    if (!rdvSelect) return;
    
    if (!idPatient) {
        const rdvOptions = rendezVousData.map(r => 
            `<option value="${r.id_rdv}">${r.patient_nom} - ${formatDate(r.date_rdv)} ${r.heure_rdv}</option>`
        ).join('');
        rdvSelect.innerHTML = `<option value="">Consultation sans RDV préalable</option>${rdvOptions}`;
        return;
    }
    
    const filteredRdv = rendezVousData.filter(r => r.id_patient == idPatient);
    const rdvOptions = filteredRdv.map(r => 
        `<option value="${r.id_rdv}">${formatDate(r.date_rdv)} ${r.heure_rdv} - ${r.motif}</option>`
    ).join('');
    
    rdvSelect.innerHTML = `<option value="">Consultation sans RDV préalable</option>${rdvOptions}`;
}

// ============================
// Sauvegarder Consultation
// ============================
async function saveConsultation() {
    console.log('=== DÉBUT saveConsultation ===');
    
    const form = document.getElementById('form-consultation');
    if (!form) {
        console.error('❌ Formulaire form-consultation non trouvé !');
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
    
    // RDV optionnel
    if (data.id_rdv && data.id_rdv !== '') {
        data.id_rdv = parseInt(data.id_rdv);
    } else {
        delete data.id_rdv; // Ne pas envoyer si vide
    }
    
    // Conversion des valeurs numériques optionnelles
    if (data.poids_kg && data.poids_kg !== '') {
        data.poids_kg = parseFloat(data.poids_kg);
    } else {
        delete data.poids_kg;
    }
    
    if (data.taille_cm && data.taille_cm !== '') {
        data.taille_cm = parseFloat(data.taille_cm);
    } else {
        delete data.taille_cm;
    }
    
    if (data.temperature_celsius && data.temperature_celsius !== '') {
        data.temperature_celsius = parseFloat(data.temperature_celsius);
    } else {
        delete data.temperature_celsius;
    }
    
    console.log('📤 MÉTHODE: POST (création)');
    console.log('📤 URL:', `${API_BASE}consultations.php`);
    console.log('📤 Données à envoyer:', JSON.stringify(data, null, 2));
    
    try {
        const response = await fetch(`${API_BASE}consultations.php`, {
            method: 'POST',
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
            console.log('✅ SUCCÈS - Consultation créée !');
            console.log('ID de la consultation:', result.id);
            showNotification('Consultation créée avec succès', 'success');
            closeModal();
            loadConsultations();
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
        showNotification('Erreur lors de la création de la consultation', 'error');
    }
    
    console.log('=== FIN saveConsultation ===');
}

// ============================
// Voir Consultation
// ============================
async function viewConsultation(id) {
    try {
        const response = await fetch(`${API_BASE}consultations.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            const c = data.data;
            
            const content = `
                <div class="consultation-details">
                    <div class="detail-section">
                        <h4>Informations générales</h4>
                        <p><strong>Patient:</strong> ${c.patient_nom}</p>
                        <p><strong>Médecin:</strong> Dr. ${c.medecin_nom}</p>
                        <p><strong>Date:</strong> ${formatDate(c.date_consultation)}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Données vitales</h4>
                        <p><strong>Poids:</strong> ${c.poids_kg ? c.poids_kg + ' kg' : 'Non renseigné'}</p>
                        <p><strong>Taille:</strong> ${c.taille_cm ? c.taille_cm + ' cm' : 'Non renseigné'}</p>
                        <p><strong>Tension:</strong> ${c.tension_arterielle || 'Non renseignée'}</p>
                        <p><strong>Température:</strong> ${c.temperature_celsius ? c.temperature_celsius + ' °C' : 'Non renseignée'}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Symptômes</h4>
                        <p>${c.symptomes || 'Non renseignés'}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Diagnostic</h4>
                        <p>${c.diagnostic || 'Non renseigné'}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Prescription</h4>
                        <p>${c.prescription || 'Aucune'}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Examens demandés</h4>
                        <p>${c.examens_demandes || 'Aucun'}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Observations</h4>
                        <p>${c.observations || 'Aucune'}</p>
                    </div>
                </div>
            `;
            
            const footer = `
                <button class="btn btn-secondary" onclick="closeModal()">Fermer</button>
                <button class="btn btn-primary" onclick="closeModal(); editConsultation(${id})">Modifier</button>
            `;
            
            showModal('Détails de la Consultation', content, footer);
        } else {
            showNotification(data.message || 'Consultation non trouvée', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la récupération de la consultation', 'error');
    }
}

// ============================
// Supprimer Consultation
// ============================
async function deleteConsultation(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette consultation ?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}consultations.php?id=${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Consultation supprimée avec succès', 'success');
            loadConsultations();
        } else {
            showNotification(result.message || 'Erreur de suppression', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la suppression', 'error');
    }
}

// ============================
// Fonction helper pour formater les dates
// ============================
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
}