<?php
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../models/RendezVous.php';

header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'];
$rendezVous = new RendezVous();

try {
    switch($method) {
        case 'GET':
            if (isset($_GET['id'])) {
                // Lire un rendez-vous spécifique
                $result = $rendezVous->readOne($_GET['id']);
            } elseif (isset($_GET['aujourdhui'])) {
                // Rendez-vous du jour
                $result = $rendezVous->getRendezVousDuJour();
            } elseif (isset($_GET['check_dispo'])) {
                // Vérifier la disponibilité
                $result = $rendezVous->checkDisponibilite(
                    $_GET['id_medecin'],
                    $_GET['date'],
                    $_GET['heure'],
                    $_GET['duree'] ?? 30,
                    $_GET['exclude_id'] ?? null
                );
            } else {
                // Lire tous les rendez-vous avec filtres
                $filters = [
                    'date_debut' => $_GET['date_debut'] ?? null,
                    'date_fin' => $_GET['date_fin'] ?? null,
                    'id_patient' => $_GET['id_patient'] ?? null,
                    'id_medecin' => $_GET['id_medecin'] ?? null,
                    'statut' => $_GET['statut'] ?? null
                ];
                $result = $rendezVous->readAll($filters);
            }
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        case 'POST':
            // Créer un nouveau rendez-vous
            error_log("=== API RENDEZ-VOUS POST - DÉBUT ===");
            
            $rawInput = file_get_contents('php://input');
            error_log("Données brutes reçues: " . $rawInput);
            
            $data = json_decode($rawInput, true);
            error_log("Données décodées: " . print_r($data, true));
            
            if (!$data) {
                error_log("ERREUR: Données invalides ou manquantes");
                jsonResponse(false, null, 'Données invalides');
            }
            
            // Validation des champs requis
            $required = ['id_patient', 'id_medecin', 'date_rdv', 'heure_rdv', 'motif'];
            foreach ($required as $field) {
                if (empty($data[$field])) {
                    error_log("ERREUR: Champ manquant - " . $field);
                    jsonResponse(false, null, "Le champ '{$field}' est requis");
                }
            }
            
            // Validation des IDs (doivent être des nombres)
            if (!is_numeric($data['id_patient']) || $data['id_patient'] <= 0) {
                error_log("ERREUR: ID patient invalide - " . $data['id_patient']);
                jsonResponse(false, null, 'ID patient invalide');
            }
            
            if (!is_numeric($data['id_medecin']) || $data['id_medecin'] <= 0) {
                error_log("ERREUR: ID médecin invalide - " . $data['id_medecin']);
                jsonResponse(false, null, 'ID médecin invalide');
            }
            
            // Validation du format de date
            $date = DateTime::createFromFormat('Y-m-d', $data['date_rdv']);
            if (!$date || $date->format('Y-m-d') !== $data['date_rdv']) {
                error_log("ERREUR: Format de date invalide - " . $data['date_rdv']);
                jsonResponse(false, null, 'Format de date invalide (YYYY-MM-DD attendu)');
            }
            
            // Validation du format d'heure
            if (!preg_match('/^([0-1][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/', $data['heure_rdv'])) {
                error_log("ERREUR: Format d'heure invalide - " . $data['heure_rdv']);
                jsonResponse(false, null, 'Format d\'heure invalide (HH:MM attendu)');
            }
            
            error_log("Toutes les validations passées avec succès");
            
            // Vérifier la disponibilité avant de créer (optionnel, ne bloque pas si erreur)
            try {
                $dispo = $rendezVous->checkDisponibilite(
                    $data['id_medecin'],
                    $data['date_rdv'],
                    $data['heure_rdv'],
                    $data['duree_minutes'] ?? 30
                );
                
                error_log("Disponibilité vérifiée: " . print_r($dispo, true));
                
                if (isset($dispo['success']) && $dispo['success'] && isset($dispo['disponible']) && !$dispo['disponible']) {
                    error_log("ERREUR: Créneau non disponible");
                    jsonResponse(false, null, 'Ce créneau n\'est pas disponible');
                }
            } catch (Exception $e) {
                // Si la vérification échoue, on continue quand même
                error_log("Avertissement vérification disponibilité: " . $e->getMessage());
            }
            
            error_log("Appel de la méthode create()");
            $result = $rendezVous->create($data);
            error_log("Résultat de create(): " . print_r($result, true));
            error_log("=== API RENDEZ-VOUS POST - FIN ===");
            
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        case 'PUT':
            // Mettre à jour un rendez-vous
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (!$data || !isset($data['id_rdv'])) {
                jsonResponse(false, null, 'ID rendez-vous requis');
            }
            
            $id = $data['id_rdv'];
            unset($data['id_rdv']);
            
            // Vérifier la disponibilité si date/heure modifiées
            if (isset($data['date_rdv']) && isset($data['heure_rdv'])) {
                $dispo = $rendezVous->checkDisponibilite(
                    $data['id_medecin'],
                    $data['date_rdv'],
                    $data['heure_rdv'],
                    $data['duree_minutes'] ?? 30,
                    $id
                );
                
                if (!$dispo['disponible']) {
                    jsonResponse(false, null, 'Ce créneau n\'est pas disponible');
                }
            }
            
            $result = $rendezVous->update($id, $data);
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        case 'DELETE':
            // Supprimer un rendez-vous
            if (!isset($_GET['id'])) {
                jsonResponse(false, null, 'ID rendez-vous requis');
            }
            
            $result = $rendezVous->delete($_GET['id']);
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        default:
            jsonResponse(false, null, 'Méthode non supportée');
            break;
    }
} catch (Exception $e) {
    error_log("Erreur API rendez-vous: " . $e->getMessage());
    jsonResponse(false, null, 'Erreur serveur: ' . $e->getMessage());
}
?>