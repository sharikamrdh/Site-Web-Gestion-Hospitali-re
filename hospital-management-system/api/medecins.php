<?php
/**
 * API REST pour la gestion des Médecins
 * Endpoints: GET, POST, PUT, DELETE
 * 
 * Exemples d'utilisation:
 * GET /api/medecins.php - Liste tous les médecins
 * GET /api/medecins.php?id=1 - Récupère le médecin avec ID=1
 * GET /api/medecins.php?search=martin - Recherche les médecins
 * GET /api/medecins.php?actif=1 - Liste les médecins actifs
 * GET /api/medecins.php?specialites=1 - Liste toutes les spécialités
 * POST /api/medecins.php - Crée un nouveau médecin
 * PUT /api/medecins.php - Met à jour un médecin
 * DELETE /api/medecins.php?id=1 - Supprime le médecin avec ID=1
 */

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../models/Medecin.php';

// Headers pour JSON
header('Content-Type: application/json; charset=utf-8');

// Récupération de la méthode HTTP
$method = $_SERVER['REQUEST_METHOD'];

// Instanciation du modèle Medecin
$medecin = new Medecin();

try {
    switch($method) {
        // ============================
        // GET - Lire des médecins
        // ============================
        case 'GET':
            if (isset($_GET['id'])) {
                // Lire un médecin spécifique par ID
                $result = $medecin->readOne($_GET['id']);
            } elseif (isset($_GET['specialites'])) {
                // Lire toutes les spécialités
                $result = $medecin->getSpecialites();
            } else {
                // Lire tous les médecins avec options
                $search = $_GET['search'] ?? '';
                $actif = isset($_GET['actif']) ? (int)$_GET['actif'] : null;
                $result = $medecin->readAll($search, $actif);
            }
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // POST - Créer un médecin
        // ============================
        case 'POST':
            // Récupération des données JSON
            $data = json_decode(file_get_contents('php://input'), true);
            
            // Validation des données
            if (!$data) {
                jsonResponse(false, null, 'Données invalides ou manquantes');
            }
            
            // Validation des champs obligatoires
            $required = ['nom', 'prenom', 'id_specialite'];
            foreach ($required as $field) {
                if (empty($data[$field])) {
                    jsonResponse(false, null, "Le champ '{$field}' est obligatoire");
                }
            }
            
            // Validation de l'ID spécialité (doit être un nombre)
            if (!is_numeric($data['id_specialite']) || $data['id_specialite'] <= 0) {
                jsonResponse(false, null, "L'ID de la spécialité doit être un nombre positif");
            }
            
            // Validation du statut actif si présent
            if (isset($data['actif']) && !in_array($data['actif'], [0, 1, '0', '1'])) {
                jsonResponse(false, null, "Le statut actif doit être 0 ou 1");
            }
            
            // Validation de l'email si présent
            if (isset($data['email']) && !empty($data['email'])) {
                if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
                    jsonResponse(false, null, "Format d'email invalide");
                }
            }
            
            // Validation de la date d'embauche si présente
            if (isset($data['date_embauche']) && !empty($data['date_embauche'])) {
                $date = DateTime::createFromFormat('Y-m-d', $data['date_embauche']);
                if (!$date || $date->format('Y-m-d') !== $data['date_embauche']) {
                    jsonResponse(false, null, "Format de date invalide (attendu: YYYY-MM-DD)");
                }
            }
            
            // Création du médecin
            $result = $medecin->create($data);
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // PUT - Mettre à jour un médecin
        // ============================
        case 'PUT':
            // Récupération des données JSON
            $data = json_decode(file_get_contents('php://input'), true);
            
            // Validation des données
            if (!$data || !isset($data['id_medecin'])) {
                jsonResponse(false, null, 'ID médecin requis pour la mise à jour');
            }
            
            // Extraction de l'ID
            $id = $data['id_medecin'];
            unset($data['id_medecin']);
            
            // Validation de l'ID spécialité si présent
            if (isset($data['id_specialite'])) {
                if (!is_numeric($data['id_specialite']) || $data['id_specialite'] <= 0) {
                    jsonResponse(false, null, "L'ID de la spécialité doit être un nombre positif");
                }
            }
            
            // Validation du statut actif si présent
            if (isset($data['actif']) && !in_array($data['actif'], [0, 1, '0', '1'])) {
                jsonResponse(false, null, "Le statut actif doit être 0 ou 1");
            }
            
            // Validation de l'email si présent
            if (isset($data['email']) && !empty($data['email'])) {
                if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
                    jsonResponse(false, null, "Format d'email invalide");
                }
            }
            
            // Validation de la date d'embauche si présente
            if (isset($data['date_embauche']) && !empty($data['date_embauche'])) {
                $date = DateTime::createFromFormat('Y-m-d', $data['date_embauche']);
                if (!$date || $date->format('Y-m-d') !== $data['date_embauche']) {
                    jsonResponse(false, null, "Format de date invalide (attendu: YYYY-MM-DD)");
                }
            }
            
            // Mise à jour du médecin
            $result = $medecin->update($id, $data);
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
        
        // ============================
        // DELETE - Supprimer un médecin
        // ============================
        case 'DELETE':
            // Vérification de l'ID
            if (!isset($_GET['id'])) {
                jsonResponse(false, null, 'ID médecin requis pour la suppression');
            }
            
            // Suppression du médecin
            $result = $medecin->delete($_GET['id']);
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
    error_log("Erreur API médecins: " . $e->getMessage());
    http_response_code(500);
    jsonResponse(false, null, 'Erreur serveur: ' . $e->getMessage());
}
?>