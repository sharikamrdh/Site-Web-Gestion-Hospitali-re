<?php
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../models/Consultation.php';

header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'];
$consultation = new Consultation();

try {
    switch($method) {
        case 'GET':
            if (isset($_GET['id'])) {
                // Lire une consultation spécifique
                $result = $consultation->readOne($_GET['id']);
            } elseif (isset($_GET['historique']) && isset($_GET['id_patient'])) {
                // Historique d'un patient
                $result = $consultation->getHistoriquePatient($_GET['id_patient']);
            } else {
                // Lire toutes les consultations avec filtres
                $filters = [
                    'id_patient' => $_GET['id_patient'] ?? null,
                    'id_medecin' => $_GET['id_medecin'] ?? null
                ];
                $result = $consultation->readAll($filters);
            }
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        case 'POST':
            // Créer une nouvelle consultation
            error_log("=== API CONSULTATION POST - DÉBUT ===");
            
            $rawInput = file_get_contents('php://input');
            error_log("Données brutes reçues: " . $rawInput);
            
            $data = json_decode($rawInput, true);
            error_log("Données décodées: " . print_r($data, true));
            
            if (!$data) {
                error_log("ERREUR: Données invalides ou manquantes");
                jsonResponse(false, null, 'Données invalides');
            }
            
            // Validation des champs requis
            $required = ['id_patient', 'id_medecin', 'date_consultation'];
            foreach ($required as $field) {
                if (empty($data[$field])) {
                    error_log("ERREUR: Champ manquant - " . $field);
                    jsonResponse(false, null, "Le champ '{$field}' est requis");
                }
            }
            
            // Validation des IDs
            if (!is_numeric($data['id_patient']) || $data['id_patient'] <= 0) {
                error_log("ERREUR: ID patient invalide - " . $data['id_patient']);
                jsonResponse(false, null, 'ID patient invalide');
            }
            
            if (!is_numeric($data['id_medecin']) || $data['id_medecin'] <= 0) {
                error_log("ERREUR: ID médecin invalide - " . $data['id_medecin']);
                jsonResponse(false, null, 'ID médecin invalide');
            }
            
            // Validation du format de date
            $date = DateTime::createFromFormat('Y-m-d', $data['date_consultation']);
            if (!$date || $date->format('Y-m-d') !== $data['date_consultation']) {
                error_log("ERREUR: Format de date invalide - " . $data['date_consultation']);
                jsonResponse(false, null, 'Format de date invalide (YYYY-MM-DD attendu)');
            }
            
            // Validation des valeurs numériques optionnelles
            if (isset($data['poids_kg']) && !empty($data['poids_kg'])) {
                if (!is_numeric($data['poids_kg']) || $data['poids_kg'] < 0 || $data['poids_kg'] > 500) {
                    error_log("ERREUR: Poids invalide - " . $data['poids_kg']);
                    jsonResponse(false, null, 'Poids invalide (doit être entre 0 et 500 kg)');
                }
            }
            
            if (isset($data['taille_cm']) && !empty($data['taille_cm'])) {
                if (!is_numeric($data['taille_cm']) || $data['taille_cm'] < 0 || $data['taille_cm'] > 300) {
                    error_log("ERREUR: Taille invalide - " . $data['taille_cm']);
                    jsonResponse(false, null, 'Taille invalide (doit être entre 0 et 300 cm)');
                }
            }
            
            if (isset($data['temperature_celsius']) && !empty($data['temperature_celsius'])) {
                if (!is_numeric($data['temperature_celsius']) || $data['temperature_celsius'] < 30 || $data['temperature_celsius'] > 45) {
                    error_log("ERREUR: Température invalide - " . $data['temperature_celsius']);
                    jsonResponse(false, null, 'Température invalide (doit être entre 30 et 45°C)');
                }
            }
            
            error_log("Toutes les validations passées avec succès");
            error_log("Appel de la méthode create()");
            
            $result = $consultation->create($data);
            error_log("Résultat de create(): " . print_r($result, true));
            error_log("=== API CONSULTATION POST - FIN ===");
            
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        case 'PUT':
            // Mettre à jour une consultation
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (!$data || !isset($data['id_consultation'])) {
                jsonResponse(false, null, 'ID consultation requis');
            }
            
            $id = $data['id_consultation'];
            unset($data['id_consultation']);
            
            $result = $consultation->update($id, $data);
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        case 'DELETE':
            // Supprimer une consultation
            if (!isset($_GET['id'])) {
                jsonResponse(false, null, 'ID consultation requis');
            }
            
            $result = $consultation->delete($_GET['id']);
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        default:
            jsonResponse(false, null, 'Méthode non supportée');
            break;
    }
} catch (Exception $e) {
    error_log("Erreur API consultations: " . $e->getMessage());
    jsonResponse(false, null, 'Erreur serveur: ' . $e->getMessage());
}
?>