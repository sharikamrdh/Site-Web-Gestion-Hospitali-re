// ============================
// App.js - Script Principal
// ============================

const API_BASE = 'api/';

// ============================
// Initialisation
// ============================
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initDashboard();
    updateDateActuelle();
});

// ============================
// Navigation
// ============================
function initNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.section');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetSection = btn.dataset.section;
            
            // Update active button
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update active section
            sections.forEach(s => s.classList.remove('active'));
            document.getElementById(targetSection).classList.add('active');
            
            // Load section data
            loadSectionData(targetSection);
        });
    });
}

function loadSectionData(section) {
    console.log('📂 Chargement section:', section);
    
    switch(section) {
        case 'dashboard':
            initDashboard();
            break;
        case 'patients':
            loadPatients();
            break;
        case 'medecins':
            loadMedecins();
            break;
        case 'rendez-vous':
            loadRendezVous();
            break;
        case 'consultations':
            loadConsultations();
            // Réattacher l'événement au bouton après chargement de la section
            setTimeout(function() {
                const btn = document.getElementById('btn-add-consultation');
                if (btn) {
                    console.log('✅ Bouton consultation trouvé dans section');
                    // Retirer les anciens événements et ajouter le nouveau
                    const newBtn = btn.cloneNode(true);
                    btn.parentNode.replaceChild(newBtn, btn);
                    newBtn.addEventListener('click', function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        console.log('🖱️ Clic sur nouvelle consultation !');
                        if (typeof showAddConsultationModal === 'function') {
                            showAddConsultationModal();
                        } else if (typeof window.showAddConsultationModal === 'function') {
                            window.showAddConsultationModal();
                        } else {
                            console.error('❌ Fonction showAddConsultationModal introuvable');
                            alert('Erreur: Le module consultations n\'est pas chargé. Rechargez la page (F5).');
                        }
                    });
                } else {
                    console.log('⚠️ Bouton consultation non trouvé');
                }
            }, 100);
            break;
        case 'facturation':
            console.log('📂 Chargement module facturation');
            if (typeof initFacturation === 'function') {
                initFacturation();
            } else if (typeof window.initFacturation === 'function') {
                window.initFacturation();
            } else {
                console.error('❌ Module facturation non chargé');
            }
            // Réattacher l'événement au bouton
            setTimeout(function() {
                const btn = document.getElementById('btn-add-facture');
                if (btn) {
                    console.log('✅ Bouton facture trouvé');
                    const newBtn = btn.cloneNode(true);
                    btn.parentNode.replaceChild(newBtn, btn);
                    newBtn.addEventListener('click', function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        console.log('🖱️ Clic sur nouvelle facture !');
                        if (typeof showAddFactureModal === 'function') {
                            showAddFactureModal();
                        } else if (typeof window.showAddFactureModal === 'function') {
                            window.showAddFactureModal();
                        } else {
                            console.error('❌ Fonction showAddFactureModal introuvable');
                        }
                    });
                }
            }, 100);
            break;
    }
}

// ============================
// Dashboard
// ============================
async function initDashboard() {
    try {
        // Charger les statistiques
        await Promise.all([
            updateTotalPatients(),
            updateTotalMedecins(),
            updateTotalConsultations(),
            loadRendezVousAujourdhui()
        ]);
    } catch (error) {
        console.error('Erreur chargement dashboard:', error);
        showNotification('Erreur de chargement du tableau de bord', 'error');
    }
}

async function updateTotalPatients() {
    try {
        const response = await fetch(`${API_BASE}patients.php?count=true`);
        const data = await response.json();
        if (data.success) {
            document.getElementById('total-patients').textContent = data.data;
        }
    } catch (error) {
        console.error('Erreur comptage patients:', error);
    }
}

async function updateTotalMedecins() {
    try {
        const response = await fetch(`${API_BASE}medecins.php?actif=1`);
        const data = await response.json();
        if (data.success) {
            document.getElementById('total-medecins').textContent = data.data.length;
        }
    } catch (error) {
        console.error('Erreur comptage médecins:', error);
    }
}

async function updateTotalConsultations() {
    try {
        const response = await fetch(`${API_BASE}consultations.php`);
        const data = await response.json();
        if (data.success) {
            document.getElementById('total-consultations').textContent = data.data.length;
        }
    } catch (error) {
        console.error('Erreur comptage consultations:', error);
    }
}

async function loadRendezVousAujourdhui() {
    try {
        const response = await fetch(`${API_BASE}rendez-vous.php?aujourdhui=1`);
        const data = await response.json();
        
        const container = document.getElementById('rdv-aujourdhui-liste');
        
        if (data.success && data.data.length > 0) {
            document.getElementById('total-rdv-jour').textContent = data.data.length;
            
            container.innerHTML = data.data.map(rdv => `
                <div class="rdv-item">
                    <h4>${rdv.heure_rdv} - ${rdv.patient_nom}</h4>
                    <p><strong>Médecin:</strong> Dr. ${rdv.medecin_nom} (${rdv.specialite})</p>
                    <p><strong>Motif:</strong> ${rdv.motif}</p>
                    <p><span class="status-badge status-${rdv.statut}">${formatStatut(rdv.statut)}</span></p>
                </div>
            `).join('');
        } else {
            document.getElementById('total-rdv-jour').textContent = '0';
            container.innerHTML = '<p class="text-center">Aucun rendez-vous aujourd\'hui</p>';
        }
    } catch (error) {
        console.error('Erreur chargement RDV du jour:', error);
        document.getElementById('rdv-aujourdhui-liste').innerHTML = 
            '<p class="text-center">Erreur de chargement</p>';
    }
}

// ============================
// Consultations
// ============================
async function loadConsultations() {
    try {
        const response = await fetch(`${API_BASE}consultations.php`);
        const data = await response.json();
        
        const tbody = document.getElementById('consultations-tbody');
        
        if (data.success && data.data.length > 0) {
            tbody.innerHTML = data.data.map(consultation => `
                <tr>
                    <td>${consultation.id_consultation}</td>
                    <td>${formatDate(consultation.date_consultation)}</td>
                    <td>${consultation.patient_nom}</td>
                    <td>Dr. ${consultation.medecin_nom}</td>
                    <td>${consultation.diagnostic || '-'}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="viewConsultation(${consultation.id_consultation})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteConsultation(${consultation.id_consultation})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">Aucune consultation trouvée</td></tr>';
        }
    } catch (error) {
        console.error('Erreur chargement consultations:', error);
        showNotification('Erreur de chargement des consultations', 'error');
    }
}

async function viewConsultation(id) {
    try {
        const response = await fetch(`${API_BASE}consultations.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            const consultation = data.data;
            showModal('Détails de la Consultation', `
                <div class="consultation-details">
                    <h4>Informations Patient</h4>
                    <p><strong>Nom:</strong> ${consultation.patient_nom}</p>
                    <p><strong>Date de naissance:</strong> ${formatDate(consultation.date_naissance)}</p>
                    <p><strong>Groupe sanguin:</strong> ${consultation.groupe_sanguin || '-'}</p>
                    <p><strong>Allergies:</strong> ${consultation.allergies || 'Aucune'}</p>
                    
                    <h4 class="mt-3">Consultation</h4>
                    <p><strong>Date:</strong> ${formatDate(consultation.date_consultation)}</p>
                    <p><strong>Médecin:</strong> Dr. ${consultation.medecin_nom} (${consultation.specialite})</p>
                    
                    <h4 class="mt-3">Examen</h4>
                    <p><strong>Poids:</strong> ${consultation.poids_kg || '-'} kg</p>
                    <p><strong>Taille:</strong> ${consultation.taille_cm || '-'} cm</p>
                    <p><strong>Tension:</strong> ${consultation.tension_arterielle || '-'}</p>
                    <p><strong>Température:</strong> ${consultation.temperature_celsius || '-'}°C</p>
                    
                    <h4 class="mt-3">Diagnostic et Traitement</h4>
                    <p><strong>Symptômes:</strong> ${consultation.symptomes || '-'}</p>
                    <p><strong>Diagnostic:</strong> ${consultation.diagnostic || '-'}</p>
                    <p><strong>Prescription:</strong> ${consultation.prescription || '-'}</p>
                    <p><strong>Examens demandés:</strong> ${consultation.examens_demandes || '-'}</p>
                    <p><strong>Observations:</strong> ${consultation.observations || '-'}</p>
                </div>
            `);
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la récupération de la consultation', 'error');
    }
}

async function deleteConsultation(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette consultation ?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}consultations.php?id=${id}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showNotification('Consultation supprimée avec succès', 'success');
            loadConsultations();
        } else {
            showNotification(data.message || 'Erreur de suppression', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur de suppression', 'error');
    }
}

// ============================
// Modal
// ============================
function showModal(title, content, footer = '') {
    const overlay = document.getElementById('modal-overlay');
    const modal = document.getElementById('modal-container');
    
    modal.innerHTML = `
        <div class="modal-header">
            <h3>${title}</h3>
            <button class="modal-close" onclick="closeModal()">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <div class="modal-body">
            ${content}
        </div>
        ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
    `;
    
    overlay.classList.add('active');
    modal.classList.add('active');
}

function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    const modal = document.getElementById('modal-container');
    
    overlay.classList.remove('active');
    modal.classList.remove('active');
}

// Fermer le modal en cliquant sur l'overlay
document.addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') {
        closeModal();
    }
    
    // Bouton nouvelle consultation
    if (e.target.id === 'btn-add-consultation' || e.target.closest('#btn-add-consultation')) {
        if (typeof showAddConsultationModal === 'function') {
            showAddConsultationModal();
        } else {
            console.error('Fonction showAddConsultationModal non trouvée');
        }
    }
});

// ============================
// Notifications
// ============================
function showNotification(message, type = 'info') {
    const container = document.getElementById('notification-container');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-times-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    notification.innerHTML = `
        <i class="fas ${icons[type]}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// ============================
// Utilitaires
// ============================
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('fr-FR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatStatut(statut) {
    const statuts = {
        'planifie': 'Planifié',
        'confirme': 'Confirmé',
        'en_cours': 'En cours',
        'realise': 'Réalisé',
        'annule': 'Annulé',
        'absent': 'Absent'
    };
    return statuts[statut] || statut;
}

function updateDateActuelle() {
    const dateElement = document.getElementById('date-actuelle');
    if (dateElement) {
        const today = new Date();
        dateElement.textContent = today.toLocaleDateString('fr-FR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
}