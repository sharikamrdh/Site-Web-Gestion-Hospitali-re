/**
 * Module Facturation et Gestion Administrative
 * 
 * Fonctionnalités :
 * - Gestion des factures
 * - Calcul automatique des coûts
 * - Enregistrement des paiements
 * - Suivi des assurances
 * - Export de factures
 * - Statistiques
 */

// Variables globales
let facturesData = [];
let tarifsData = [];
let assurancesData = [];
let patientsFacturation = [];
let currentFacture = null;

// ============================
// Initialisation
// ============================
document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ facturation.js chargé');
    
    // Vérifier si on est sur la section facturation
    setTimeout(function() {
        const btnFacture = document.getElementById('btn-add-facture');
        if (btnFacture) {
            btnFacture.addEventListener('click', function(e) {
                e.preventDefault();
                showAddFactureModal();
            });
        }
    }, 500);
});

// Rendre les fonctions globales
window.showAddFactureModal = showAddFactureModal;
window.loadFactures = loadFactures;
window.viewFacture = viewFacture;
window.exportFacture = exportFacture;
window.showPaiementModal = showPaiementModal;

// ============================
// Chargement des données
// ============================
async function initFacturation() {
    console.log('📂 Initialisation module facturation');
    await Promise.all([
        loadFactures(),
        loadTarifs(),
        loadAssurances(),
        loadPatientsForFacturation(),
        loadStatistiquesFacturation()
    ]);
}

async function loadFactures(filters = {}) {
    try {
        let url = `${API_BASE}facturation.php`;
        const params = new URLSearchParams(filters);
        if (params.toString()) {
            url += '?' + params.toString();
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            facturesData = data.data || [];
            displayFactures(facturesData);
        } else {
            console.error('Erreur chargement factures:', data.message);
        }
    } catch (error) {
        console.error('Erreur chargement factures:', error);
    }
}

async function loadTarifs() {
    try {
        console.log('🔄 Appel API tarifs...');
        const response = await fetch(`${API_BASE}facturation.php?tarifs=1`);
        console.log('📡 Response status tarifs:', response.status);
        
        const text = await response.text();
        console.log('📦 Réponse brute tarifs:', text.substring(0, 200));
        
        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            console.error('❌ Erreur parsing JSON tarifs:', e);
            tarifsData = [];
            return;
        }
        
        if (data.success) {
            tarifsData = data.data || [];
            console.log(`✅ ${tarifsData.length} tarifs chargés`);
        } else {
            console.error('❌ Erreur API tarifs:', data.message);
            tarifsData = [];
        }
    } catch (error) {
        console.error('❌ Erreur chargement tarifs:', error);
        tarifsData = [];
    }
}

async function loadAssurances() {
    try {
        console.log('🔄 Appel API assurances...');
        const response = await fetch(`${API_BASE}facturation.php?assurances=1`);
        console.log('📡 Response status assurances:', response.status);
        
        const text = await response.text();
        console.log('📦 Réponse brute assurances:', text.substring(0, 200));
        
        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            console.error('❌ Erreur parsing JSON assurances:', e);
            assurancesData = [];
            return;
        }
        
        if (data.success) {
            assurancesData = data.data || [];
            console.log(`✅ ${assurancesData.length} assurances chargées`);
        } else {
            console.error('❌ Erreur API assurances:', data.message);
            assurancesData = [];
        }
    } catch (error) {
        console.error('❌ Erreur chargement assurances:', error);
        assurancesData = [];
    }
}

async function loadPatientsForFacturation() {
    try {
        console.log('🔄 Appel API patients.php...');
        const response = await fetch(`${API_BASE}patients.php`);
        console.log('📡 Response status:', response.status);
        
        const data = await response.json();
        console.log('📦 Données reçues:', data);
        
        if (data.success) {
            patientsFacturation = data.data || [];
            console.log(`✅ ${patientsFacturation.length} patients chargés pour facturation`);
        } else {
            console.error('❌ Erreur API patients:', data.message);
            patientsFacturation = [];
        }
    } catch (error) {
        console.error('❌ Erreur chargement patients:', error);
        patientsFacturation = [];
    }
}

async function loadStatistiquesFacturation() {
    try {
        const response = await fetch(`${API_BASE}facturation.php?statistiques=1`);
        const data = await response.json();
        if (data.success && data.data) {
            displayStatistiquesFacturation(data.data);
        }
    } catch (error) {
        console.error('Erreur chargement statistiques:', error);
    }
}

// ============================
// Affichage des factures
// ============================
function displayFactures(factures) {
    const tbody = document.getElementById('factures-tbody');
    if (!tbody) return;
    
    if (factures && factures.length > 0) {
        tbody.innerHTML = factures.map(f => {
            const statutClass = getStatutClass(f.statut);
            const statutLabel = getStatutLabel(f.statut);
            
            return `
                <tr>
                    <td><strong>${f.numero_facture}</strong></td>
                    <td>${formatDate(f.date_facture)}</td>
                    <td>${f.patient_nom || 'N/A'}</td>
                    <td class="text-right">${formatMontant(f.montant_total)}</td>
                    <td class="text-right">${formatMontant(f.montant_patient)}</td>
                    <td><span class="badge ${statutClass}">${statutLabel}</span></td>
                    <td>
                        <button class="btn btn-sm btn-info" onclick="viewFacture(${f.id_facture})" title="Voir">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-success" onclick="showPaiementModal(${f.id_facture})" title="Paiement">
                            <i class="fas fa-euro-sign"></i>
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="exportFacture(${f.id_facture})" title="Exporter">
                            <i class="fas fa-file-pdf"></i>
                        </button>
                        ${f.statut !== 'payee' && f.statut !== 'annulee' ? `
                            <button class="btn btn-sm btn-danger" onclick="annulerFacture(${f.id_facture})" title="Annuler">
                                <i class="fas fa-times"></i>
                            </button>
                        ` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    } else {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">Aucune facture trouvée</td></tr>';
    }
}

function displayStatistiquesFacturation(stats) {
    // Mettre à jour les cartes de statistiques si elles existent
    if (stats.facturation) {
        const elCa = document.getElementById('stat-ca-total');
        if (elCa) elCa.textContent = formatMontant(stats.facturation.ca_total || 0);
        
        const elNbFactures = document.getElementById('stat-nb-factures');
        if (elNbFactures) elNbFactures.textContent = stats.facturation.nb_factures || 0;
    }
    
    if (stats.paiements) {
        const elEncaisse = document.getElementById('stat-encaisse');
        if (elEncaisse) elEncaisse.textContent = formatMontant(stats.paiements.total_encaisse || 0);
    }
    
    if (stats.impayes) {
        const elImpayes = document.getElementById('stat-impayes');
        if (elImpayes) elImpayes.textContent = formatMontant(stats.impayes.montant_impaye || 0);
    }
}

// ============================
// Modal Nouvelle Facture
// ============================
async function showAddFactureModal() {
    console.log('🖱️ Ouverture modal nouvelle facture');
    
    // Toujours recharger les données pour être sûr d'avoir les dernières
    console.log('⏳ Chargement des données...');
    
    try {
        await loadPatientsForFacturation();
        await loadTarifs();
        await loadAssurances();
    } catch (error) {
        console.error('❌ Erreur lors du chargement des données:', error);
    }
    
    console.log('📋 Patients chargés:', patientsFacturation.length);
    console.log('📋 Tarifs chargés:', tarifsData.length);
    console.log('📋 Assurances chargées:', assurancesData.length);
    
    // Vérifier si on a des patients
    if (patientsFacturation.length === 0) {
        showNotification('Aucun patient trouvé. Veuillez d\'abord ajouter des patients.', 'warning');
        return;
    }
    
    // Vérifier si on a des tarifs (sinon suggérer d'installer)
    if (tarifsData.length === 0) {
        showNotification('Aucun tarif trouvé. Exécutez install_facturation.php pour créer les tables.', 'warning');
    }
    
    const patientsOptions = patientsFacturation.map(p => 
        `<option value="${p.id_patient}">${p.nom} ${p.prenom}</option>`
    ).join('');
    
    console.log('🔧 Options patients générées:', patientsOptions.length > 0 ? 'OK' : 'VIDE');
    
    // Ajouter le taux de remboursement dans les data attributes
    const assurancesOptions = assurancesData.map(a => 
        `<option value="${a.id_assurance}" data-taux="${a.taux_remboursement || a.taux_couverture_base || 70}">${a.nom} (${a.taux_remboursement || a.taux_couverture_base || 70}%)</option>`
    ).join('');
    
    console.log('🔧 Options assurances générées:', assurancesOptions.length > 0 ? 'OK' : 'VIDE');
    
    const tarifsGrouped = groupTarifsByCategorie(tarifsData);
    console.log('🔧 Tarifs groupés:', Object.keys(tarifsGrouped));
    
    const content = `
        <form id="form-facture">
            <div class="form-row">
                <div class="form-group">
                    <label>Patient * <span style="color:#666;font-size:0.8em">(${patientsFacturation.length} disponibles)</span></label>
                    <select name="id_patient" id="select-patient-facture" required onchange="loadPatientAssurances(this.value)">
                        <option value="">-- Sélectionner un patient --</option>
                        ${patientsOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label>Date de facture *</label>
                    <input type="date" name="date_facture" value="${new Date().toISOString().split('T')[0]}" required>
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Assurance / Mutuelle <span style="color:#666;font-size:0.8em">(${assurancesData.length} disponibles)</span></label>
                    <select name="id_assurance" id="select-assurance" onchange="recalculerTotauxFacture()">
                        <option value="" data-taux="0">-- Aucune (paiement direct 100%) --</option>
                        ${assurancesOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label>N° Prise en charge</label>
                    <input type="text" name="numero_prise_en_charge" placeholder="Optionnel">
                </div>
            </div>
            
            <h4>Lignes de facturation <span style="color:#666;font-size:0.8em">(${tarifsData.length} tarifs disponibles)</span></h4>
            <div id="lignes-facture-container">
                <div class="ligne-facture" data-index="0">
                    ${generateLigneFactureHtml(0, tarifsGrouped)}
                </div>
            </div>
            
            <button type="button" class="btn btn-secondary btn-sm" onclick="addLigneFacture()">
                <i class="fas fa-plus"></i> Ajouter une ligne
            </button>
            
            <div class="facture-totaux" style="margin-top: 20px; padding: 15px; background: #f8f9fa; border-radius: 5px;">
                <div class="form-row">
                    <div class="form-group">
                        <label>Sous-total HT</label>
                        <input type="text" id="total-ht" readonly value="0.00 €">
                    </div>
                    <div class="form-group">
                        <label>TVA</label>
                        <input type="text" id="total-tva" readonly value="0.00 €">
                    </div>
                    <div class="form-group">
                        <label><strong>Total TTC</strong></label>
                        <input type="text" id="total-ttc" readonly value="0.00 €" style="font-weight: bold;">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Prise en charge assurance</label>
                        <input type="text" id="total-assurance" readonly value="0.00 €">
                    </div>
                    <div class="form-group">
                        <label><strong>Reste à charge patient</strong></label>
                        <input type="text" id="total-patient" readonly value="0.00 €" style="font-weight: bold; color: #dc3545;">
                    </div>
                </div>
            </div>
            
            <div class="form-group" style="margin-top: 15px;">
                <label>Notes</label>
                <textarea name="notes" rows="2" placeholder="Notes optionnelles..."></textarea>
            </div>
        </form>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
        <button class="btn btn-primary" onclick="saveFacture()">Créer la facture</button>
    `;
    
    showModal('Nouvelle Facture', content, footer);
    
    // Initialiser le calcul des totaux
    setTimeout(recalculerTotauxFacture, 100);
}

function generateLigneFactureHtml(index, tarifsGrouped) {
    let tarifOptions = '<option value="">-- Sélectionner un acte --</option>';
    
    for (const [categorie, tarifs] of Object.entries(tarifsGrouped)) {
        tarifOptions += `<optgroup label="${formatCategorie(categorie)}">`;
        tarifs.forEach(t => {
            // Utiliser libelle au lieu de code_acte (compatible avec votre structure)
            tarifOptions += `<option value="${t.id_tarif}" 
                data-prix="${t.prix_unitaire}" 
                data-tva="${t.tva_applicable || 0}"
                data-taux="${t.taux_remboursement || 70}"
                data-desc="${t.libelle}"
                data-cat="${t.categorie || t.type || 'autre'}">
                ${t.libelle} (${formatMontant(t.prix_unitaire)})
            </option>`;
        });
        tarifOptions += '</optgroup>';
    }
    
    return `
        <div class="form-row" style="border: 1px solid #ddd; padding: 10px; margin-bottom: 10px; border-radius: 5px;">
            <div class="form-group" style="flex: 2;">
                <label>Acte / Prestation</label>
                <select name="lignes[${index}][id_tarif]" onchange="updateLigneFromTarif(this, ${index})">
                    ${tarifOptions}
                </select>
            </div>
            <div class="form-group">
                <label>Description</label>
                <input type="text" name="lignes[${index}][description]" class="ligne-desc" required>
            </div>
            <div class="form-group" style="width: 100px;">
                <label>Qté</label>
                <input type="number" name="lignes[${index}][quantite]" class="ligne-qte" value="1" min="1" 
                       onchange="recalculerTotauxFacture()">
            </div>
            <div class="form-group" style="width: 120px;">
                <label>Prix unit.</label>
                <input type="number" name="lignes[${index}][prix_unitaire]" class="ligne-prix" step="0.01" 
                       onchange="recalculerTotauxFacture()">
            </div>
            <input type="hidden" name="lignes[${index}][categorie]" class="ligne-cat" value="autre">
            <button type="button" class="btn btn-sm btn-danger" onclick="removeLigneFacture(this)" style="margin-top: 25px;">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
}

function addLigneFacture() {
    const container = document.getElementById('lignes-facture-container');
    const index = container.querySelectorAll('.ligne-facture').length;
    
    const tarifsGrouped = groupTarifsByCategorie(tarifsData);
    
    const newLigne = document.createElement('div');
    newLigne.className = 'ligne-facture';
    newLigne.dataset.index = index;
    newLigne.innerHTML = generateLigneFactureHtml(index, tarifsGrouped);
    
    container.appendChild(newLigne);
}

function removeLigneFacture(btn) {
    const ligne = btn.closest('.ligne-facture');
    if (document.querySelectorAll('.ligne-facture').length > 1) {
        ligne.remove();
        recalculerTotauxFacture();
    } else {
        showNotification('Vous devez garder au moins une ligne', 'warning');
    }
}

function updateLigneFromTarif(select, index) {
    const option = select.options[select.selectedIndex];
    const container = select.closest('.ligne-facture');
    
    if (option.value && container) {
        // Remplir la description
        const descField = container.querySelector('.ligne-desc');
        if (descField) descField.value = option.dataset.desc || '';
        
        // Remplir le prix
        const prixField = container.querySelector('.ligne-prix');
        if (prixField) prixField.value = option.dataset.prix || '';
        
        // Remplir la catégorie (champ caché)
        const catField = container.querySelector('.ligne-cat');
        if (catField) catField.value = option.dataset.cat || 'autre';
        
        console.log('📝 Ligne mise à jour:', {
            description: option.dataset.desc,
            prix: option.dataset.prix,
            categorie: option.dataset.cat
        });
    }
    
    recalculerTotauxFacture();
}

function recalculerTotauxFacture() {
    let totalHt = 0;
    let totalTva = 0;
    
    // Récupérer le taux de remboursement de l'assurance sélectionnée
    const selectAssurance = document.getElementById('select-assurance');
    let tauxRemboursement = 0; // Par défaut 0% si pas d'assurance
    
    if (selectAssurance && selectAssurance.value) {
        const selectedOption = selectAssurance.options[selectAssurance.selectedIndex];
        tauxRemboursement = parseFloat(selectedOption.dataset.taux) || 0;
    }
    
    console.log('🏥 Assurance sélectionnée - Taux de remboursement:', tauxRemboursement + '%');
    
    document.querySelectorAll('.ligne-facture').forEach(ligne => {
        const qte = parseFloat(ligne.querySelector('.ligne-qte')?.value) || 1;
        const prix = parseFloat(ligne.querySelector('.ligne-prix')?.value) || 0;
        
        // Pas de TVA sur les actes médicaux
        const tva = 0;
        
        const ht = qte * prix;
        const montantTva = ht * (tva / 100);
        
        totalHt += ht;
        totalTva += montantTva;
    });
    
    const totalTtc = totalHt + totalTva;
    const totalRemboursable = totalTtc * (tauxRemboursement / 100);
    const totalPatient = totalTtc - totalRemboursable;
    
    // Mettre à jour les champs s'ils existent
    const elHt = document.getElementById('total-ht');
    const elTva = document.getElementById('total-tva');
    const elTtc = document.getElementById('total-ttc');
    const elAssurance = document.getElementById('total-assurance');
    const elPatient = document.getElementById('total-patient');
    
    if (elHt) elHt.value = formatMontant(totalHt);
    if (elTva) elTva.value = formatMontant(totalTva);
    if (elTtc) elTtc.value = formatMontant(totalTtc);
    if (elAssurance) elAssurance.value = formatMontant(totalRemboursable) + ` (${tauxRemboursement}%)`;
    if (elPatient) elPatient.value = formatMontant(totalPatient);
    
    console.log('💰 Totaux recalculés:', { 
        totalHt, 
        totalTva, 
        totalTtc, 
        tauxRemboursement: tauxRemboursement + '%',
        totalRemboursable, 
        totalPatient 
    });
}

// ============================
// Sauvegarder Facture
// ============================
async function saveFacture() {
    console.log('=== Création facture ===');
    
    const form = document.getElementById('form-facture');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    const data = {
        id_patient: formData.get('id_patient'),
        date_facture: formData.get('date_facture'),
        id_assurance: formData.get('id_assurance') || null,
        numero_prise_en_charge: formData.get('numero_prise_en_charge') || null,
        notes: formData.get('notes') || null,
        lignes: []
    };
    
    // Collecter les lignes
    document.querySelectorAll('.ligne-facture').forEach((ligne, i) => {
        const desc = ligne.querySelector('.ligne-desc')?.value;
        const prix = ligne.querySelector('.ligne-prix')?.value;
        
        if (desc && prix) {
            data.lignes.push({
                id_tarif: ligne.querySelector(`[name="lignes[${i}][id_tarif]"]`)?.value || null,
                description: desc,
                categorie: ligne.querySelector('.ligne-cat')?.value || 'autre',
                quantite: ligne.querySelector('.ligne-qte')?.value || 1,
                prix_unitaire: prix
            });
        }
    });
    
    if (data.lignes.length === 0) {
        showNotification('Ajoutez au moins une ligne de facturation', 'error');
        return;
    }
    
    console.log('📤 Données facture:', data);
    
    try {
        const response = await fetch(`${API_BASE}facturation.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        console.log('Résultat:', result);
        
        if (result.success) {
            showNotification(`Facture ${result.numero} créée avec succès`, 'success');
            closeModal();
            loadFactures();
            loadStatistiquesFacturation();
        } else {
            showNotification(result.message || 'Erreur de création', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la création de la facture', 'error');
    }
}

// ============================
// Voir Facture
// ============================
async function viewFacture(id) {
    try {
        const response = await fetch(`${API_BASE}facturation.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            currentFacture = data.data;
            displayFactureDetails(currentFacture);
        } else {
            showNotification(data.message || 'Facture non trouvée', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la récupération de la facture', 'error');
    }
}

function displayFactureDetails(f) {
    const lignesHtml = f.lignes.map(l => `
        <tr>
            <td>${l.description}</td>
            <td class="text-center">${l.quantite}</td>
            <td class="text-right">${formatMontant(l.prix_unitaire)}</td>
            <td class="text-right">${formatMontant(l.montant_ttc)}</td>
            <td class="text-center">${l.taux_remboursement}%</td>
        </tr>
    `).join('');
    
    const paiementsHtml = f.paiements && f.paiements.length > 0 ? f.paiements.map(p => `
        <tr>
            <td>${formatDate(p.date_paiement)}</td>
            <td>${p.mode_paiement}</td>
            <td class="text-right">${formatMontant(p.montant)}</td>
            <td>${p.reference_paiement || '-'}</td>
        </tr>
    `).join('') : '<tr><td colspan="4" class="text-center">Aucun paiement</td></tr>';
    
    const content = `
        <div class="facture-detail">
            <div class="facture-header" style="display: flex; justify-content: space-between; margin-bottom: 20px;">
                <div>
                    <h3>Facture ${f.numero_facture}</h3>
                    <p><strong>Date:</strong> ${formatDate(f.date_facture)}</p>
                    <p><strong>Échéance:</strong> ${formatDate(f.date_echeance)}</p>
                    <p><strong>Statut:</strong> <span class="badge ${getStatutClass(f.statut)}">${getStatutLabel(f.statut)}</span></p>
                </div>
                <div>
                    <h4>Patient</h4>
                    <p><strong>${f.patient_nom}</strong></p>
                    <p>${f.patient_adresse || ''}</p>
                    <p>${f.patient_telephone || ''}</p>
                </div>
            </div>
            
            ${f.assurance_nom ? `
                <div class="assurance-info" style="background: #e3f2fd; padding: 10px; border-radius: 5px; margin-bottom: 15px;">
                    <strong>Assurance:</strong> ${f.assurance_nom} (${f.type_assurance || ''})
                    ${f.numero_prise_en_charge ? `<br><strong>N° PEC:</strong> ${f.numero_prise_en_charge}` : ''}
                </div>
            ` : ''}
            
            <h4>Détail des prestations</h4>
            <table class="table" style="width: 100%; margin-bottom: 20px;">
                <thead>
                    <tr>
                        <th>Description</th>
                        <th class="text-center">Qté</th>
                        <th class="text-right">P.U.</th>
                        <th class="text-right">Total</th>
                        <th class="text-center">Remb.</th>
                    </tr>
                </thead>
                <tbody>
                    ${lignesHtml}
                </tbody>
            </table>
            
            <div class="facture-totaux" style="text-align: right; background: #f8f9fa; padding: 15px; border-radius: 5px;">
                <p>Sous-total HT: <strong>${formatMontant(f.sous_total)}</strong></p>
                <p>TVA: <strong>${formatMontant(f.montant_tva)}</strong></p>
                <p style="font-size: 1.2em;">Total TTC: <strong>${formatMontant(f.montant_total)}</strong></p>
                <hr>
                <p style="color: #28a745;">Prise en charge assurance: <strong>-${formatMontant(f.montant_prise_en_charge)}</strong></p>
                <p style="font-size: 1.3em; color: #dc3545;">
                    <strong>Reste à charge: ${formatMontant(f.montant_patient)}</strong>
                </p>
            </div>
            
            <h4 style="margin-top: 20px;">Historique des paiements</h4>
            <table class="table" style="width: 100%;">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Mode</th>
                        <th class="text-right">Montant</th>
                        <th>Référence</th>
                    </tr>
                </thead>
                <tbody>
                    ${paiementsHtml}
                </tbody>
            </table>
            
            <div style="text-align: right; margin-top: 10px;">
                <p><strong>Total payé:</strong> ${formatMontant(f.montant_paye || 0)}</p>
                <p style="color: ${f.solde_restant > 0 ? '#dc3545' : '#28a745'}; font-size: 1.2em;">
                    <strong>Solde restant: ${formatMontant(f.solde_restant || 0)}</strong>
                </p>
            </div>
        </div>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Fermer</button>
        ${f.solde_restant > 0 ? `
            <button class="btn btn-success" onclick="closeModal(); showPaiementModal(${f.id_facture})">
                <i class="fas fa-euro-sign"></i> Enregistrer un paiement
            </button>
        ` : ''}
        <button class="btn btn-primary" onclick="exportFacture(${f.id_facture})">
            <i class="fas fa-file-pdf"></i> Exporter PDF
        </button>
    `;
    
    showModal('Détails de la Facture', content, footer);
}

// ============================
// Modal Paiement
// ============================
function showPaiementModal(idFacture) {
    const content = `
        <form id="form-paiement">
            <input type="hidden" name="id_facture" value="${idFacture}">
            
            <div class="form-row">
                <div class="form-group">
                    <label>Date du paiement *</label>
                    <input type="date" name="date_paiement" value="${new Date().toISOString().split('T')[0]}" required>
                </div>
                <div class="form-group">
                    <label>Montant (€) *</label>
                    <input type="number" name="montant" step="0.01" min="0.01" required>
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Mode de paiement *</label>
                    <select name="mode_paiement" required>
                        <option value="especes">Espèces</option>
                        <option value="carte_bancaire">Carte bancaire</option>
                        <option value="cheque">Chèque</option>
                        <option value="virement">Virement</option>
                        <option value="tiers_payant">Tiers payant (assurance)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Payeur</label>
                    <select name="payeur">
                        <option value="patient">Patient</option>
                        <option value="assurance">Assurance</option>
                        <option value="autre">Autre</option>
                    </select>
                </div>
            </div>
            
            <div class="form-group">
                <label>Référence (n° chèque, transaction...)</label>
                <input type="text" name="reference_paiement" placeholder="Optionnel">
            </div>
            
            <div class="form-group">
                <label>Notes</label>
                <textarea name="notes" rows="2" placeholder="Notes optionnelles..."></textarea>
            </div>
        </form>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Annuler</button>
        <button class="btn btn-success" onclick="savePaiement()">
            <i class="fas fa-check"></i> Enregistrer le paiement
        </button>
    `;
    
    showModal('Enregistrer un paiement', content, footer);
}

async function savePaiement() {
    const form = document.getElementById('form-paiement');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    try {
        const response = await fetch(`${API_BASE}facturation.php?action=paiement`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Paiement enregistré avec succès', 'success');
            closeModal();
            loadFactures();
            loadStatistiquesFacturation();
        } else {
            showNotification(result.message || 'Erreur', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de l\'enregistrement', 'error');
    }
}

// ============================
// Export Facture PDF
// ============================
async function exportFacture(id) {
    try {
        const response = await fetch(`${API_BASE}facturation.php?id=${id}`);
        const data = await response.json();
        
        if (data.success) {
            generateFacturePDF(data.data);
        } else {
            showNotification('Erreur lors de l\'export', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de l\'export', 'error');
    }
}

function generateFacturePDF(f) {
    // Créer le contenu HTML de la facture
    const lignesHtml = f.lignes.map(l => `
        <tr>
            <td style="padding: 8px; border-bottom: 1px solid #ddd;">${l.description}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${l.quantite}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatMontant(l.prix_unitaire)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatMontant(l.montant_ttc)}</td>
        </tr>
    `).join('');
    
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Facture ${f.numero_facture}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
                .header { display: flex; justify-content: space-between; margin-bottom: 40px; }
                .logo { font-size: 24px; font-weight: bold; color: #007bff; }
                .facture-info { text-align: right; }
                .patient-info { margin-bottom: 30px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                th { background: #007bff; color: white; padding: 10px; text-align: left; }
                .totaux { text-align: right; }
                .totaux p { margin: 5px 0; }
                .total-final { font-size: 1.3em; color: #dc3545; margin-top: 10px; }
                .footer { margin-top: 50px; font-size: 12px; color: #666; text-align: center; }
            </style>
        </head>
        <body>
            <div class="header">
                <div class="logo">
                    🏥 Hôpital Central<br>
                    <small style="font-size: 14px; font-weight: normal;">123 Avenue de la Santé<br>75000 Paris</small>
                </div>
                <div class="facture-info">
                    <h2>FACTURE</h2>
                    <p><strong>N°:</strong> ${f.numero_facture}</p>
                    <p><strong>Date:</strong> ${formatDate(f.date_facture)}</p>
                    <p><strong>Échéance:</strong> ${formatDate(f.date_echeance)}</p>
                </div>
            </div>
            
            <div class="patient-info">
                <h3>Patient</h3>
                <p><strong>${f.patient_nom}</strong></p>
                <p>${f.patient_adresse || ''}</p>
                <p>N° Sécu: ${f.patient_numero_secu || 'Non renseigné'}</p>
            </div>
            
            <table>
                <thead>
                    <tr>
                        <th>Description</th>
                        <th style="text-align: center;">Qté</th>
                        <th style="text-align: right;">P.U.</th>
                        <th style="text-align: right;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${lignesHtml}
                </tbody>
            </table>
            
            <div class="totaux">
                <p>Sous-total HT: <strong>${formatMontant(f.sous_total)}</strong></p>
                <p>TVA: <strong>${formatMontant(f.montant_tva)}</strong></p>
                <p style="font-size: 1.2em;">Total TTC: <strong>${formatMontant(f.montant_total)}</strong></p>
                <hr style="width: 200px; margin-left: auto;">
                <p style="color: #28a745;">Prise en charge: <strong>-${formatMontant(f.montant_prise_en_charge)}</strong></p>
                <p class="total-final"><strong>NET À PAYER: ${formatMontant(f.montant_patient)}</strong></p>
            </div>
            
            <div class="footer">
                <p>Document généré le ${new Date().toLocaleDateString('fr-FR')} - Hôpital Central - SIRET: 123 456 789 00001</p>
            </div>
        </body>
        </html>
    `;
    
    // Ouvrir dans une nouvelle fenêtre pour impression
    const printWindow = window.open('', '_blank');
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    
    // Optionnel : lancer l'impression automatiquement
    setTimeout(() => {
        printWindow.print();
    }, 500);
}

// ============================
// Annuler Facture
// ============================
async function annulerFacture(id) {
    if (!confirm('Êtes-vous sûr de vouloir annuler cette facture ?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}facturation.php?id=${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Facture annulée', 'success');
            loadFactures();
        } else {
            showNotification(result.message || 'Erreur', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de l\'annulation', 'error');
    }
}

// ============================
// Fonctions utilitaires
// ============================
function formatMontant(montant) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(montant || 0);
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('fr-FR');
}

function formatCategorie(cat) {
    const labels = {
        'consultation': 'Consultations',
        'examen': 'Examens',
        'hospitalisation': 'Hospitalisation',
        'medicament': 'Médicaments',
        'acte_medical': 'Actes médicaux',
        'autre': 'Autres'
    };
    return labels[cat] || cat;
}

function getStatutClass(statut) {
    const classes = {
        'brouillon': 'badge-secondary',
        'emise': 'badge-info',
        'envoyee': 'badge-primary',
        'payee_partiellement': 'badge-warning',
        'payee': 'badge-success',
        'annulee': 'badge-danger',
        'remboursee': 'badge-success'
    };
    return classes[statut] || 'badge-secondary';
}

function getStatutLabel(statut) {
    const labels = {
        'brouillon': 'Brouillon',
        'emise': 'Émise',
        'envoyee': 'Envoyée',
        'payee_partiellement': 'Partiellement payée',
        'payee': 'Payée',
        'annulee': 'Annulée',
        'remboursee': 'Remboursée'
    };
    return labels[statut] || statut;
}

function groupTarifsByCategorie(tarifs) {
    return tarifs.reduce((acc, t) => {
        if (!acc[t.categorie]) acc[t.categorie] = [];
        acc[t.categorie].push(t);
        return acc;
    }, {});
}

async function loadPatientAssurances(idPatient) {
    if (!idPatient) return;
    
    try {
        const response = await fetch(`${API_BASE}facturation.php?assurances=1&id_patient=${idPatient}`);
        const data = await response.json();
        
        if (data.success && data.data.length > 0) {
            const assurance = data.data.find(a => a.est_principal) || data.data[0];
            document.getElementById('select-assurance').value = assurance.id_assurance;
        }
    } catch (error) {
        console.error('Erreur chargement assurances patient:', error);
    }
}

// ============================
// Modal Tarifs
// ============================
async function showTarifsModal() {
    await loadTarifs();
    
    const tarifsGrouped = groupTarifsByCategorie(tarifsData);
    let content = '<div class="tarifs-container">';
    
    for (const [categorie, tarifs] of Object.entries(tarifsGrouped)) {
        content += `
            <div class="tarif-category" style="margin-bottom: 20px;">
                <h4 style="background: #007bff; color: white; padding: 10px; border-radius: 5px;">
                    <i class="fas fa-tag"></i> ${formatCategorie(categorie)}
                </h4>
                <table class="table" style="width: 100%;">
                    <thead>
                        <tr>
                            <th>Code</th>
                            <th>Libellé</th>
                            <th class="text-right">Prix</th>
                            <th class="text-center">Remb.</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tarifs.map(t => `
                            <tr>
                                <td><code>${t.code_acte}</code></td>
                                <td>${t.libelle}</td>
                                <td class="text-right">${formatMontant(t.prix_unitaire)}</td>
                                <td class="text-center">${t.taux_remboursement}%</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }
    
    content += '</div>';
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Fermer</button>
        <button class="btn btn-primary" onclick="showAddTarifModal()">
            <i class="fas fa-plus"></i> Ajouter un tarif
        </button>
    `;
    
    showModal('Grille Tarifaire', content, footer);
}

function showAddTarifModal() {
    const content = `
        <form id="form-tarif">
            <div class="form-row">
                <div class="form-group">
                    <label>Code acte *</label>
                    <input type="text" name="code_acte" required placeholder="Ex: CONS-SPEC">
                </div>
                <div class="form-group">
                    <label>Catégorie *</label>
                    <select name="categorie" required>
                        <option value="consultation">Consultation</option>
                        <option value="examen">Examen</option>
                        <option value="hospitalisation">Hospitalisation</option>
                        <option value="medicament">Médicament</option>
                        <option value="acte_medical">Acte médical</option>
                        <option value="autre">Autre</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Libellé *</label>
                <input type="text" name="libelle" required placeholder="Description de l'acte">
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Prix unitaire (€) *</label>
                    <input type="number" name="prix_unitaire" step="0.01" required>
                </div>
                <div class="form-group">
                    <label>TVA (%)</label>
                    <input type="number" name="tva_applicable" step="0.1" value="0">
                </div>
                <div class="form-group">
                    <label>Taux remboursement (%)</label>
                    <input type="number" name="taux_remboursement" value="70">
                </div>
            </div>
        </form>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="showTarifsModal()">Retour</button>
        <button class="btn btn-primary" onclick="saveTarif()">Enregistrer</button>
    `;
    
    showModal('Nouveau Tarif', content, footer);
}

async function saveTarif() {
    const form = document.getElementById('form-tarif');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    // Ajouter remboursable par défaut
    data.remboursable = true;
    
    console.log('📤 Envoi tarif:', data);
    
    try {
        const response = await fetch(`${API_BASE}facturation.php?action=tarif`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        console.log('📡 Response status:', response.status);
        
        const text = await response.text();
        console.log('📦 Réponse brute:', text);
        
        let result;
        try {
            result = JSON.parse(text);
        } catch (e) {
            console.error('❌ Erreur parsing JSON:', e);
            showNotification('Erreur serveur: réponse invalide', 'error');
            return;
        }
        
        console.log('📦 Résultat:', result);
        
        if (result.success) {
            showNotification(result.message || 'Tarif enregistré avec succès', 'success');
            // Recharger les tarifs
            await loadTarifs();
            showTarifsModal();
        } else {
            showNotification(result.message || 'Erreur lors de la sauvegarde', 'error');
        }
    } catch (error) {
        console.error('❌ Erreur:', error);
        showNotification('Erreur lors de l\'enregistrement: ' + error.message, 'error');
    }
}

// ============================
// Modal Assurances
// ============================
async function showAssurancesModal() {
    await loadAssurances();
    
    const content = `
        <div class="assurances-container">
            <table class="table" style="width: 100%;">
                <thead>
                    <tr>
                        <th>Nom</th>
                        <th>Type</th>
                        <th class="text-center">Taux couverture</th>
                        <th>Contact</th>
                    </tr>
                </thead>
                <tbody>
                    ${assurancesData.map(a => `
                        <tr>
                            <td><strong>${a.nom}</strong></td>
                            <td><span class="badge badge-info">${formatTypeAssurance(a.type_assurance)}</span></td>
                            <td class="text-center">${a.taux_couverture_base}%</td>
                            <td>
                                ${a.telephone ? `<i class="fas fa-phone"></i> ${a.telephone}` : ''}
                                ${a.email ? `<br><i class="fas fa-envelope"></i> ${a.email}` : ''}
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Fermer</button>
    `;
    
    showModal('Assurances & Mutuelles Partenaires', content, footer);
}

function formatTypeAssurance(type) {
    const labels = {
        'mutuelle': 'Mutuelle',
        'assurance_privee': 'Assurance Privée',
        'securite_sociale': 'Sécurité Sociale',
        'autre': 'Autre'
    };
    return labels[type] || type;
}

// ============================
// Modal Historique Paiements
// ============================
function showHistoriquePaiementsModal() {
    const patientsOptions = patientsFacturation.map(p => 
        `<option value="${p.id_patient}">${p.nom} ${p.prenom}</option>`
    ).join('');
    
    const content = `
        <div class="form-group">
            <label>Sélectionner un patient</label>
            <select id="select-patient-historique" onchange="loadHistoriquePaiementsPatient(this.value)">
                <option value="">-- Choisir un patient --</option>
                ${patientsOptions}
            </select>
        </div>
        <div id="historique-paiements-container">
            <p class="text-center" style="color: #666;">Sélectionnez un patient pour voir son historique de paiements.</p>
        </div>
    `;
    
    const footer = `
        <button class="btn btn-secondary" onclick="closeModal()">Fermer</button>
    `;
    
    showModal('Historique des Paiements', content, footer);
}

async function loadHistoriquePaiementsPatient(idPatient) {
    if (!idPatient) return;
    
    const container = document.getElementById('historique-paiements-container');
    container.innerHTML = '<p class="text-center">Chargement...</p>';
    
    try {
        const response = await fetch(`${API_BASE}facturation.php?paiements=1&id_patient=${idPatient}`);
        const data = await response.json();
        
        if (data.success && data.data.length > 0) {
            const totalPaye = data.data.reduce((sum, p) => sum + parseFloat(p.montant), 0);
            
            container.innerHTML = `
                <div style="margin: 15px 0; padding: 10px; background: #d4edda; border-radius: 5px;">
                    <strong>Total payé :</strong> ${formatMontant(totalPaye)}
                </div>
                <table class="table" style="width: 100%;">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>N° Facture</th>
                            <th>Mode</th>
                            <th class="text-right">Montant</th>
                            <th>Référence</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.data.map(p => `
                            <tr>
                                <td>${formatDate(p.date_paiement)}</td>
                                <td><a href="#" onclick="viewFacture(${p.id_facture}); return false;">${p.numero_facture}</a></td>
                                <td>${formatModePaiement(p.mode_paiement)}</td>
                                <td class="text-right">${formatMontant(p.montant)}</td>
                                <td>${p.reference_paiement || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } else {
            container.innerHTML = '<p class="text-center" style="color: #666;">Aucun paiement enregistré pour ce patient.</p>';
        }
    } catch (error) {
        console.error('Erreur:', error);
        container.innerHTML = '<p class="text-center" style="color: red;">Erreur lors du chargement.</p>';
    }
}

function formatModePaiement(mode) {
    const labels = {
        'especes': 'Espèces',
        'carte_bancaire': 'Carte bancaire',
        'cheque': 'Chèque',
        'virement': 'Virement',
        'tiers_payant': 'Tiers payant'
    };
    return labels[mode] || mode;
}

// ============================
// Filtres Factures
// ============================
function filterFactures() {
    const statut = document.getElementById('filter-statut-facture')?.value || '';
    const dateDebut = document.getElementById('filter-date-debut')?.value || '';
    const dateFin = document.getElementById('filter-date-fin')?.value || '';
    
    const filters = {};
    if (statut) filters.statut = statut;
    if (dateDebut) filters.date_debut = dateDebut;
    if (dateFin) filters.date_fin = dateFin;
    
    loadFactures(filters);
}

function resetFacturesFilters() {
    document.getElementById('filter-statut-facture').value = '';
    document.getElementById('filter-date-debut').value = '';
    document.getElementById('filter-date-fin').value = '';
    loadFactures();
}

// Rendre les nouvelles fonctions globales
window.showTarifsModal = showTarifsModal;
window.showAssurancesModal = showAssurancesModal;
window.showHistoriquePaiementsModal = showHistoriquePaiementsModal;
window.filterFactures = filterFactures;
window.resetFacturesFilters = resetFacturesFilters;
window.initFacturation = initFacturation;