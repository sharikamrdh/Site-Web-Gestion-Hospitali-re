<?php
/**
 * API REST pour la gestion des Patients
 * Endpoints: GET, POST, PUT, DELETE
 * 
 * Exemples d'utilisation:
 * GET /api/patients.php - Liste tous les patients
 * GET /api/patients.php?id=1 - Récupère le patient avec ID=1
 * GET /api/patients.php?search=dupont - Recherche les patients
 * GET /api/patients.php?count=true - Compte les patients
 * POST /api/patients.php - Crée un nouveau patient
 * PUT /api/patients.php - Met à jour un patient
 * DELETE /api/patients.php?id=1 - Supprime le patient avec ID=1
 */

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../models/Patient.php';

// Headers pour JSON
header('Content-Type: application/json; charset=utf-8');

// Récupération de la méthode HTTP
$method = $_SERVER['REQUEST_METHOD'];

try {
    // Instanciation du modèle Patient dans le bloc try
    $patient = new Patient();
    
    switch($method) {
        // ============================
        // GET - Lire des patients
        // ============================
        case 'GET':
            if (isset($_GET['id'])) {
                // Lire un patient spécifique par ID
                $result = $patient->readOne($_GET['id']);
            } elseif (isset($_GET['count'])) {
                // Compter les patients (avec recherche optionnelle)
                $search = $_GET['search'] ?? '';
                $result = $patient->count($search);
            } else {
                // Lire tous les patients avec options
                $search = $_GET['search'] ?? '';
                $limit = $_GET['limit'] ?? 100;
                $offset = $_GET['offset'] ?? 0;
                $result = $patient->readAll($search, $limit, $offset);
            }
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // POST - Créer un patient
        // ============================
        case 'POST':
            // Récupération des données JSON
            $data = json_decode(file_get_contents('php://input'), true);
            
            // Validation des données
            if (!$data) {
                jsonResponse(false, null, 'Données invalides ou manquantes');
            }
            
            // Validation des champs obligatoires
            $required = ['nom', 'prenom', 'date_naissance', 'sexe'];
            foreach ($required as $field) {
                if (empty($data[$field])) {
                    jsonResponse(false, null, "Le champ '{$field}' est obligatoire");
                }
            }
            
            // Validation du sexe
            if (!in_array($data['sexe'], ['M', 'F', 'Autre'])) {
                jsonResponse(false, null, "Le sexe doit être 'M', 'F' ou 'Autre'");
            }
            
            // Validation de la date de naissance (format)
            $date = DateTime::createFromFormat('Y-m-d', $data['date_naissance']);
            if (!$date || $date->format('Y-m-d') !== $data['date_naissance']) {
                jsonResponse(false, null, "Format de date invalide (attendu: YYYY-MM-DD)");
            }
            
            // Création du patient
            $result = $patient->create($data);
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // PUT - Mettre à jour un patient
        // ============================
        case 'PUT':
            // Récupération des données JSON
            $data = json_decode(file_get_contents('php://input'), true);
            
            // Validation des données
            if (!$data || !isset($data['id_patient'])) {
                jsonResponse(false, null, 'ID patient requis pour la mise à jour');
            }
            
            // Extraction de l'ID
            $id = $data['id_patient'];
            unset($data['id_patient']);
            
            // Validation des champs obligatoires si présents
            if (isset($data['sexe']) && !in_array($data['sexe'], ['M', 'F', 'Autre'])) {
                jsonResponse(false, null, "Le sexe doit être 'M', 'F' ou 'Autre'");
            }
            
            // Validation de la date si présente
            if (isset($data['date_naissance'])) {
                $date = DateTime::createFromFormat('Y-m-d', $data['date_naissance']);
                if (!$date || $date->format('Y-m-d') !== $data['date_naissance']) {
                    jsonResponse(false, null, "Format de date invalide (attendu: YYYY-MM-DD)");
                }
            }
            
            // Mise à jour du patient
            $result = $patient->update($id, $data);
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // DELETE - Supprimer un patient
        // ============================
        case 'DELETE':
            // Vérification de l'ID
            if (!isset($_GET['id'])) {
                jsonResponse(false, null, 'ID patient requis pour la suppression');
            }
            
            // Suppression du patient
            $result = $patient->delete($_GET['id']);
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // Méthode non supportée
        // ============================
        default:
            http_response_code(405);
            jsonResponse(false, null, 'Méthode HTTP non supportée');
            break;
    }
    
} catch (Exception $e) {
    // Gestion des erreurs
    error_log("Erreur API patients: " . $e->getMessage());
    http_response_code(500);
    jsonResponse(false, null, 'Erreur serveur: ' . $e->getMessage());
}
?>