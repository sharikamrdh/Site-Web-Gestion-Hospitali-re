<?php
/**
 * API REST pour la Facturation et Gestion Administrative
 * 
 * Endpoints:
 * - GET /api/facturation.php - Liste des factures
 * - GET /api/facturation.php?id=X - Détails d'une facture
 * - GET /api/facturation.php?tarifs=1 - Liste des tarifs
 * - GET /api/facturation.php?assurances=1 - Liste des assurances
 * - GET /api/facturation.php?paiements=1&id_patient=X - Historique paiements
 * - GET /api/facturation.php?statistiques=1 - Statistiques
 * - POST /api/facturation.php - Créer une facture
 * - POST /api/facturation.php?action=paiement - Enregistrer un paiement
 * - POST /api/facturation.php?action=tarif - Sauvegarder un tarif
 * - POST /api/facturation.php?action=assurance_patient - Associer assurance
 * - PUT /api/facturation.php - Mettre à jour une facture
 * - DELETE /api/facturation.php?id=X - Supprimer/Annuler une facture
 */

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../models/Facturation.php';

$method = $_SERVER['REQUEST_METHOD'];

try {
    // Instanciation dans le bloc try
    $facturation = new Facturation();
    
    switch($method) {
        // ============================
        // GET - Lecture
        // ============================
        case 'GET':
            // Détails d'une facture
            if (isset($_GET['id'])) {
                $result = $facturation->getFacture($_GET['id']);
            }
            // Liste des tarifs
            elseif (isset($_GET['tarifs'])) {
                $categorie = $_GET['categorie'] ?? null;
                $result = $facturation->getTarifs($categorie);
            }
            // Liste des assurances
            elseif (isset($_GET['assurances'])) {
                if (isset($_GET['id_patient'])) {
                    $result = $facturation->getAssurancesPatient($_GET['id_patient']);
                } else {
                    $result = $facturation->getAssurances();
                }
            }
            // Historique des paiements
            elseif (isset($_GET['paiements'])) {
                if (isset($_GET['id_patient'])) {
                    $result = $facturation->getHistoriquePaiements($_GET['id_patient']);
                } else {
                    $result = ['success' => false, 'message' => 'ID patient requis'];
                }
            }
            // Statistiques
            elseif (isset($_GET['statistiques'])) {
                $dateDebut = $_GET['date_debut'] ?? null;
                $dateFin = $_GET['date_fin'] ?? null;
                $result = $facturation->getStatistiques($dateDebut, $dateFin);
            }
            // Calcul coût consultation
            elseif (isset($_GET['calcul_consultation'])) {
                $result = $facturation->calculerCoutConsultation($_GET['id_consultation']);
            }
            // Calcul coût hospitalisation
            elseif (isset($_GET['calcul_hospitalisation'])) {
                $result = $facturation->calculerCoutHospitalisation($_GET['id_hospitalisation']);
            }
            // Liste des factures avec filtres
            else {
                $filters = [
                    'id_patient' => $_GET['id_patient'] ?? null,
                    'statut' => $_GET['statut'] ?? null,
                    'date_debut' => $_GET['date_debut'] ?? null,
                    'date_fin' => $_GET['date_fin'] ?? null
                ];
                $result = $facturation->getFactures($filters);
            }
            
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // POST - Création
        // ============================
        case 'POST':
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (!$data) {
                jsonResponse(false, null, 'Données invalides');
            }
            
            $action = $_GET['action'] ?? 'facture';
            
            switch($action) {
                // Créer une facture
                case 'facture':
                    // Validation
                    if (empty($data['id_patient'])) {
                        jsonResponse(false, null, 'ID patient requis');
                    }
                    if (empty($data['date_facture'])) {
                        $data['date_facture'] = date('Y-m-d');
                    }
                    
                    $result = $facturation->createFacture($data);
                    break;
                
                // Enregistrer un paiement
                case 'paiement':
                    $required = ['id_facture', 'montant', 'mode_paiement', 'date_paiement'];
                    foreach ($required as $field) {
                        if (empty($data[$field])) {
                            jsonResponse(false, null, "Le champ '{$field}' est requis");
                        }
                    }
                    
                    $result = $facturation->enregistrerPaiement($data);
                    break;
                
                // Sauvegarder un tarif
                case 'tarif':
                    $required = ['code_acte', 'libelle', 'categorie', 'prix_unitaire'];
                    foreach ($required as $field) {
                        if (empty($data[$field])) {
                            jsonResponse(false, null, "Le champ '{$field}' est requis");
                        }
                    }
                    
                    $result = $facturation->saveTarif($data);
                    break;
                
                // Associer assurance à un patient
                case 'assurance_patient':
                    $required = ['id_patient', 'id_assurance', 'numero_adherent', 'date_debut'];
                    foreach ($required as $field) {
                        if (empty($data[$field])) {
                            jsonResponse(false, null, "Le champ '{$field}' est requis");
                        }
                    }
                    
                    $result = $facturation->associerAssurancePatient($data);
                    break;
                
                // Ajouter une ligne à une facture
                case 'ligne':
                    if (empty($data['id_facture'])) {
                        jsonResponse(false, null, 'ID facture requis');
                    }
                    
                    $required = ['description', 'categorie', 'prix_unitaire'];
                    foreach ($required as $field) {
                        if (empty($data[$field])) {
                            jsonResponse(false, null, "Le champ '{$field}' est requis");
                        }
                    }
                    
                    $idLigne = $facturation->addLigneFacture($data['id_facture'], $data);
                    $facturation->recalculerTotaux($data['id_facture']);
                    $result = ['success' => true, 'id' => $idLigne, 'message' => 'Ligne ajoutée'];
                    break;
                
                default:
                    $result = ['success' => false, 'message' => 'Action non reconnue'];
            }
            
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // PUT - Mise à jour
        // ============================
        case 'PUT':
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (!$data || empty($data['id_facture'])) {
                jsonResponse(false, null, 'ID facture requis');
            }
            
            // Mise à jour du statut
            if (isset($data['statut'])) {
                $result = $facturation->updateStatutFacture(
                    $data['id_facture'], 
                    $data['statut'],
                    $data['mode_paiement'] ?? null
                );
            } else {
                $result = ['success' => false, 'message' => 'Aucune modification spécifiée'];
            }
            
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // DELETE - Suppression/Annulation
        // ============================
        case 'DELETE':
            if (!isset($_GET['id'])) {
                jsonResponse(false, null, 'ID facture requis');
            }
            
            // On ne supprime pas réellement, on annule
            $result = $facturation->updateStatutFacture($_GET['id'], 'annulee');
            
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        default:
            jsonResponse(false, null, 'Méthode non supportée');
    }
    
} catch (Exception $e) {
    error_log("Erreur API facturation: " . $e->getMessage());
    jsonResponse(false, null, 'Erreur serveur: ' . $e->getMessage());
}
?>