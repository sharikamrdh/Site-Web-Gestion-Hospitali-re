// ============================
// Patients.js
// ============================

// ============================
// Initialisation
// ============================
document.addEventListener('DOMContentLoaded', () => {
    initPatients();
});

function initPatients() {
    // Bouton ajouter patient
    document.getElementById('btn-add-patient')?.addEventListener('click', showAddPatientModal);
    
    // Recherche
    let searchTimeout;
    document.getElementById('search-patients')?.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            loadPatients(e.target.value);
        }, 500);
    });
}

// ============================
// Chargement des Patients
// ============================
async function loadPatients(search = '') {
    try {
        const url = search 
            ? `${API_BASE}patients.php?search=${encodeURIComponent(search)}`
            : `${API_BASE}patients.php`;
            
        const response = await fetch(url);
        const data = await response.json();
        
        const tbody = document.getElementById('patients-tbody');
        
        if (data.success && data.data.length > 0) {
            tbody.innerHTML = data.data.map(patient => `
                <tr>
                    <td>${patient.id_patient}</td>
                    <td>${patient.nom}</td>
                    <td>${patient.prenom}</td>
                    <td>${formatDate(patient.date_naissance)}</td>
                    <td>${patient.sexe}</td>
                    <td>${patient.telephone || '-'}</td>
                    <td>${patient.email || '-'}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="viewPatient(${patient.id_patient})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-success" onclick="editPatient(${patient.id_patient})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deletePatient(${patient.id_patient})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">Aucun patient trouvé</td></tr>';
        }
    } catch (error) {
        console.error('Erreur chargement patients:', error);
        showNotification('Erreur de chargement des patients', 'error');
    }
}

// ============================
// Modal Ajouter Patient
// ============================
function showAddPatientModal() {
    const content = `
        <form id="form-patient">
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
            
            <div class="form-row">
                <div class="form-group">
                    <label>Date de Naissance *</label>
                    <input type="date" name="date_naissance" required>
                </div>
                <div class="form-group">
                    <label>Sexe *</label>
                    <select name="sexe" required>
                        <option value="">Sélectionner...</option>
                        <option value="M">Masculin</option>
                        <option value="F">Féminin</option>
                        <option value="Autre">Autre</option>
                    </select>
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Numéro de Sécurité Sociale</label>
                    <input type="text" name="numero_secu" maxlength="15">
                </div>
                <div class="form-group">
                    <label>Téléphone</label>
                    <input type="tel" name="telephone">
                </div>
            </div>
            
            <div class="form-group">
                <label>Email</label>
                <input type="email" name="email">
            </div>
            
            <div class="form-group">
                <label>Adresse</label>
                <input type="text" name="adresse">
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Ville</label>
                    <input type="text" name="ville">
                </div>
                <div class="form-group">
                    <label>Code Postal</label>
                    <input type="text" name="code_postal" maxlength="10">
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Groupe Sanguin</label>
                    <select name="groupe_sanguin">
                        <option value="">Sélectionner...</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                    </select>
                </div>
            </div>
            
            <div class="form-group">
                <label>Allergies</label>
                <textarea name="allergies" rows="3"></textarea>
            </div>
        </form>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
        <button class="btn btn-primary" onclick="savePatient()">Enregistrer</button>
    `;
    
    showModal('Nouveau Patient', content, footer);
}

// ============================
// Sauvegarder Patient
// ============================
async function savePatient() {
    const form = document.getElementById('form-patient');
    const formData = new FormData(form);
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const data = Object.fromEntries(formData.entries());
    
    try {
        const response = await fetch(`${API_BASE}patients.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Patient créé avec succès', 'success');
            closeModal();
            loadPatients();
            updateTotalPatients();
        } else {
            showNotification(result.message || 'Erreur de création', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la création du patient', 'error');
    }
}

// ============================
// Voir Patient
// ============================
async function viewPatient(id) {
    try {
        const response = await fetch(`${API_BASE}patients.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            const patient = data.data;
            const content = `
                <div class="patient-details">
                    <h4>Informations Personnelles</h4>
                    <p><strong>Nom complet:</strong> ${patient.nom} ${patient.prenom}</p>
                    <p><strong>Date de naissance:</strong> ${formatDate(patient.date_naissance)}</p>
                    <p><strong>Sexe:</strong> ${patient.sexe}</p>
                    <p><strong>Numéro de sécurité sociale:</strong> ${patient.numero_secu || '-'}</p>
                    
                    <h4 class="mt-3">Contact</h4>
                    <p><strong>Téléphone:</strong> ${patient.telephone || '-'}</p>
                    <p><strong>Email:</strong> ${patient.email || '-'}</p>
                    <p><strong>Adresse:</strong> ${patient.adresse || '-'}</p>
                    <p><strong>Ville:</strong> ${patient.ville || '-'}</p>
                    <p><strong>Code postal:</strong> ${patient.code_postal || '-'}</p>
                    
                    <h4 class="mt-3">Informations Médicales</h4>
                    <p><strong>Groupe sanguin:</strong> ${patient.groupe_sanguin || '-'}</p>
                    <p><strong>Allergies:</strong> ${patient.allergies || 'Aucune'}</p>
                    <p><strong>Date d'inscription:</strong> ${formatDateTime(patient.date_inscription)}</p>
                </div>
            `;
            
            showModal('Détails du Patient', content);
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la récupération du patient', 'error');
    }
}

// ============================
// Modifier Patient
// ============================
async function editPatient(id) {
    try {
        const response = await fetch(`${API_BASE}patients.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            const patient = data.data;
            
            const content = `
                <form id="form-patient-edit">
                    <input type="hidden" name="id_patient" value="${patient.id_patient}">
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Nom *</label>
                            <input type="text" name="nom" value="${patient.nom}" required>
                        </div>
                        <div class="form-group">
                            <label>Prénom *</label>
                            <input type="text" name="prenom" value="${patient.prenom}" required>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Date de Naissance *</label>
                            <input type="date" name="date_naissance" value="${patient.date_naissance}" required>
                        </div>
                        <div class="form-group">
                            <label>Sexe *</label>
                            <select name="sexe" required>
                                <option value="M" ${patient.sexe === 'M' ? 'selected' : ''}>Masculin</option>
                                <option value="F" ${patient.sexe === 'F' ? 'selected' : ''}>Féminin</option>
                                <option value="Autre" ${patient.sexe === 'Autre' ? 'selected' : ''}>Autre</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Numéro de Sécurité Sociale</label>
                            <input type="text" name="numero_secu" value="${patient.numero_secu || ''}" maxlength="15">
                        </div>
                        <div class="form-group">
                            <label>Téléphone</label>
                            <input type="tel" name="telephone" value="${patient.telephone || ''}">
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" name="email" value="${patient.email || ''}">
                    </div>
                    
                    <div class="form-group">
                        <label>Adresse</label>
                        <input type="text" name="adresse" value="${patient.adresse || ''}">
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Ville</label>
                            <input type="text" name="ville" value="${patient.ville || ''}">
                        </div>
                        <div class="form-group">
                            <label>Code Postal</label>
                            <input type="text" name="code_postal" value="${patient.code_postal || ''}" maxlength="10">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Groupe Sanguin</label>
                            <select name="groupe_sanguin">
                                <option value="">Sélectionner...</option>
                                <option value="A+" ${patient.groupe_sanguin === 'A+' ? 'selected' : ''}>A+</option>
                                <option value="A-" ${patient.groupe_sanguin === 'A-' ? 'selected' : ''}>A-</option>
                                <option value="B+" ${patient.groupe_sanguin === 'B+' ? 'selected' : ''}>B+</option>
                                <option value="B-" ${patient.groupe_sanguin === 'B-' ? 'selected' : ''}>B-</option>
                                <option value="AB+" ${patient.groupe_sanguin === 'AB+' ? 'selected' : ''}>AB+</option>
                                <option value="AB-" ${patient.groupe_sanguin === 'AB-' ? 'selected' : ''}>AB-</option>
                                <option value="O+" ${patient.groupe_sanguin === 'O+' ? 'selected' : ''}>O+</option>
                                <option value="O-" ${patient.groupe_sanguin === 'O-' ? 'selected' : ''}>O-</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Allergies</label>
                        <textarea name="allergies" rows="3">${patient.allergies || ''}</textarea>
                    </div>
                </form>
            `;
            
            const footer = `
                <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button class="btn btn-primary" onclick="updatePatient()">Mettre à jour</button>
            `;
            
            showModal('Modifier Patient', content, footer);
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la récupération du patient', 'error');
    }
}

// ============================
// Mettre à jour Patient
// ============================
async function updatePatient() {
    const form = document.getElementById('form-patient-edit');
    const formData = new FormData(form);
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const data = Object.fromEntries(formData.entries());
    
    try {
        const response = await fetch(`${API_BASE}patients.php`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Patient mis à jour avec succès', 'success');
            closeModal();
            loadPatients();
        } else {
            showNotification(result.message || 'Erreur de mise à jour', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la mise à jour du patient', 'error');
    }
}

// ============================
// Supprimer Patient
// ============================
async function deletePatient(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce patient ? Cette action supprimera également tous ses rendez-vous et consultations.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}patients.php?id=${id}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showNotification('Patient supprimé avec succès', 'success');
            loadPatients();
            updateTotalPatients();
        } else {
            showNotification(data.message || 'Erreur de suppression', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur de suppression', 'error');
    }
}